// Stripe: checkout, invoices, refunds, and the messages Stripe sends back.
// The key is entered by Saul in Supabase as STRIPE_SECRET_KEY. Card numbers never touch this code.
// deno-lint-ignore-file no-explicit-any
import { db, env, hmac, insert, one, order, pageFor, patch, rpc, Say, SB, SITE, usd } from "./lib.ts";
import { gotIt, invoiced, PAGE, runs, toldSaul } from "./mail.ts";

const API = env("STRIPE_API_BASE") || "https://api.stripe.com";
const VERSION = "2024-06-20";
const EVENTS = ["checkout.session.completed", "checkout.session.expired", "invoice.paid", "charge.refunded"];
export const payReady = () => !!env("STRIPE_SECRET_KEY");
export const liveMode = () => /^(sk|rk)_live_/.test(env("STRIPE_SECRET_KEY"));
export const hookName = () => liveMode() ? "stripe_hook" : "stripe_hook_test";

function form(o: any, pre = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined || v === null || v === "") continue;
    const name = pre ? `${pre}[${k}]` : k;
    if (typeof v === "object") form(v, name, out); else out.append(name, String(v));
  }
  return out;
}
export async function stripe(method: string, path: string, params?: any, once = "") {
  const r = await fetch(`${API}/v1/${path}`, {
    method, signal: AbortSignal.timeout(20000),
    headers: {
      Authorization: `Bearer ${env("STRIPE_SECRET_KEY")}`, "Stripe-Version": VERSION,
      ...(params && method !== "GET" ? { "Content-Type": "application/x-www-form-urlencoded" } : {}), ...(once ? { "Idempotency-Key": once } : {}),
    },
    body: params && method !== "GET" ? form(params).toString() : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e: any = new Error(`Stripe: ${d.error?.message || r.status}`); e.code = d.error?.code; throw e; }
  return d;
}

const label: Record<string, string> = { classified: "A classified in The Bold Italic, pinned on our calendar and sent in a regular email newsletter", photo: "A photo story from The Bold Italic, with a classified pinned on our calendar", feature: "A feature in The Bold Italic, with a photo story and a pinned classified" };
function lines(o: any, extra: number) {
  const about = `${o.title}${runs(o) ? `, ${runs(o)}` : ""}`.slice(0, 300);
  return [{ name: label[o.product], about, cents: o.amount_cents - extra }, ...(extra ? [{ name: "Photographer", about: "", cents: extra }] : [])];
}

// Our name and logo on Stripe's page. Saul's Stripe account carries his own name, and it's used for more than ads.
// Stripe draws a logo 28 pixels tall at most (and 150 wide on a phone), so it gets the script alone, cut close: with a city
// line under it the script came out half the size. sf.png and la.png are still the receipts' logos.
const look = (_o: any) => ({
  display_name: "The Bold Italic", logo: { type: "url", url: `${SITE}/assets/store/brand/wordmark.png` }, icon: { type: "url", url: `${SITE}/assets/store/brand/b.png` },
  background_color: "#fff6e6", button_color: "#1e1b1b", font_family: "source_sans_pro", border_style: "pill",
});

// Card, Apple Pay or Google Pay, on Stripe's own page.
export async function checkout(o: any, extra: number): Promise<string> {
  const ask = {
    mode: "payment", submit_type: "pay", payment_method_types: ["card"], customer_email: o.buyer_email, client_reference_id: o.id,
    line_items: lines(o, extra).map((l) => ({ quantity: 1, price_data: { currency: "usd", unit_amount: l.cents, product_data: { name: l.name, description: l.about } } })),
    payment_intent_data: { description: `${o.code}: ${o.title}`.slice(0, 400), receipt_email: o.buyer_email, metadata: { order: o.id, code: o.code } },
    metadata: { order: o.id, code: o.code }, expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
    success_url: `${pageFor("order", o.buyer_key, o)}&paid=1`, cancel_url: pageFor(PAGE[o.product], o.buyer_key, o),
  };
  // If Stripe ever turns down the look, the buyer still gets a page to pay on.
  const s = await stripe("POST", "checkout/sessions", { ...ask, branding_settings: look(o) }, `checkout-${o.id}`)
    .catch((e) => { if (!/branding|display_name|logo|icon|font|border|color/i.test(e.message)) throw e; console.error("look", e.message); return stripe("POST", "checkout/sessions", ask, `checkout-${o.id}-plain`); });
  await patch("store_orders", `id=eq.${o.id}`, { stripe_session: s.id });
  return s.url;
}

// An emailed invoice. Stripe sends it; the date is held until `due`.
export async function invoice(o: any, extra: number, due: Date, dueSaid: string) {
  const meta = { order: o.id, code: o.code };
  const c = await stripe("POST", "customers", { email: o.buyer_email, name: o.buyer_name, metadata: meta }, `customer-${o.id}`);
  const inv = await stripe("POST", "invoices", {
    customer: c.id, collection_method: "send_invoice", due_date: Math.floor(+due / 1000), auto_advance: "false", pending_invoice_items_behavior: "exclude", payment_settings: { payment_method_types: ["card"] },
    description: `${o.code}. We’re holding ${runs(o) || "your spot"} until ${dueSaid}.`, metadata: meta,
  }, `invoice-${o.id}`);
  for (const [i, l] of lines(o, extra).entries()) {
    await stripe("POST", "invoiceitems", { customer: c.id, invoice: inv.id, amount: l.cents, currency: "usd", description: l.about ? `${l.name}: ${l.about}` : l.name }, `item-${o.id}-${i}`);
  }
  await stripe("POST", `invoices/${inv.id}/finalize`, { auto_advance: "false" }, `final-${o.id}`);
  const sent = await stripe("POST", `invoices/${inv.id}/send`, {}, `send-${o.id}`);
  const u = await patch("store_orders", `id=eq.${o.id}`, { stripe_invoice: inv.id, stripe_invoice_url: sent.hosted_invoice_url });
  await invoiced(u, dueSaid);
  return u;
}

// Marks an order paid exactly once, however many times Stripe or the buyer's browser reports it.
export async function paid(o: any, payment: string) {
  const u = await patch("store_orders", `id=eq.${o.id}&paid_at=is.null`, { status: "review", paid_at: new Date().toISOString(), stripe_payment: payment || null, hold_until: null });
  if (!u) return await order(o.id);
  let fee = Math.round(u.amount_cents * 0.029) + 30, card = null;
  try { const p = await stripe("GET", `payment_intents/${payment}?expand[]=latest_charge.balance_transaction`); fee = p.latest_charge?.balance_transaction?.fee ?? fee; card = cardFrom(p.latest_charge); } catch { /* the estimate stands */ }
  if (card) u.details = { ...u.details, card };                          // which card, for the buyer's receipt. Only the brand and the last four digits.
  await patch("store_orders", `id=eq.${u.id}`, { fee_cents: fee, ...(card ? { details: u.details } : {}) });
  const slot = u.slot_id ? await one(`store_slots?id=eq.${u.slot_id}`) : null;
  const left = slot?.kind === "photo" ? slot.capacity - await rpc("store_taken", { p_slot: slot.id }) : null;      // an email has no limit
  await gotIt(u);
  await toldSaul(u, left);
  return u;
}

const cardFrom = (charge: any) => { const c = charge?.payment_method_details?.card; return c?.last4 ? { brand: String(c.brand || ""), last4: String(c.last4), wallet: String(c.wallet?.type || "") } : null; };
// For an order paid before we kept this: ask Stripe once, when the buyer opens their receipt.
export async function cardOf(o: any) {
  const p = await stripe("GET", `payment_intents/${o.stripe_payment}?expand[]=latest_charge`), card = cardFrom(p.latest_charge);
  return card ? (await patch("store_orders", `id=eq.${o.id}`, { details: { ...o.details, card } })) || o : o;
}

// Asks Stripe directly. Used when the buyer lands back on our page and by the ten-minute check, so a lost message never loses an order.
export async function settle(o: any) {
  if (!payReady() || o.paid_at) return o;
  if (o.stripe_session) {
    const s = await stripe("GET", `checkout/sessions/${o.stripe_session}`);
    if (s.payment_status === "paid") return await paid(o, s.payment_intent);
  }
  if (o.stripe_invoice) {
    const i = await stripe("GET", `invoices/${o.stripe_invoice}`);
    if (i.status === "paid") return await paid(o, i.payment_intent);
  }
  return o;
}
export const closeSession = (id: string) => stripe("POST", `checkout/sessions/${id}/expire`, {}).catch(() => null);
export const voidInvoice = (id: string) => stripe("POST", `invoices/${id}/void`, {});

export async function refund(o: any) {
  if (!o.stripe_payment) throw new Say("This order has no card payment on file, so it has to be refunded in Stripe.");
  try { await stripe("POST", "refunds", { payment_intent: o.stripe_payment, metadata: { order: o.id, code: o.code } }, `refund-${o.id}`); }
  catch (e) { if ((e as any).code !== "charge_already_refunded") throw new Say(`The ${usd(o.amount_cents)} refund didn’t go through. ${(e as Error).message}`, 502); }
}

// ---------------------------------------------------------------- Stripe calling us
// The first time the key shows up, the store registers its own address with Stripe and keeps the signing secret.
// "soon" holds the place while that happens, so the timer and the Orders tab can't both do it.
export const connected = async () => { const s = await one(`store_secrets?name=eq.${hookName()}`); return !!s && s.value !== "soon"; };
export async function connect() {
  if (!payReady()) return false;
  const name = hookName(), was = await one(`store_secrets?name=eq.${name}`);
  if (was && (was.value !== "soon" || Date.now() - +new Date(was.updated_at) < 3e5)) return false;
  if (was) await db(`store_secrets?name=eq.${name}`, "DELETE");
  if (!await insert("store_secrets", { name, value: "soon" }).catch(() => null)) return false;
  try {
    const url = `${env("STORE_FN") || `${SB}/functions/v1/store`}/hook`;
    const h = await stripe("POST", "webhook_endpoints", { url, enabled_events: EVENTS, api_version: VERSION, description: "The Bold Italic ad store" });
    await patch("store_secrets", `name=eq.${name}`, { value: h.secret, updated_at: new Date().toISOString() });
    return true;
  } catch (e) { await db(`store_secrets?name=eq.${name}`, "DELETE"); throw e; }
}
export async function heard(req: Request, undo: (o: any) => Promise<void>) {
  const raw = await req.text(), sig = req.headers.get("stripe-signature") || "";
  const secret = (await one(`store_secrets?name=eq.${hookName()}`))?.value;
  const t = sig.match(/(?:^|,)t=(\d+)/)?.[1] || "0", given = [...sig.matchAll(/v1=([0-9a-f]{64})/g)].map((m) => m[1]);
  if (!secret || Math.abs(Date.now() / 1000 - Number(t)) > 300 || !given.includes(await hmac(secret, `${t}.${raw}`))) throw new Say("Not from Stripe.", 400);
  const e = JSON.parse(raw), x = e.data.object;
  if (e.type === "charge.refunded") {                                    // refunded from Stripe's own dashboard
    const o = x.payment_intent ? await one(`store_orders?stripe_payment=eq.${encodeURIComponent(x.payment_intent)}`) : null;
    if (o && x.refunded && o.status !== "refunded") await undo(o);
    return;
  }
  const o = await order(String(x.metadata?.order || ""));
  if (!o) return;
  if (e.type === "checkout.session.completed" && x.payment_status === "paid") await paid(o, x.payment_intent);
  if (e.type === "checkout.session.expired" && o.status === "pending" && o.stripe_session === x.id) await patch("store_orders", `id=eq.${o.id}&status=eq.pending`, { status: "expired", hold_until: null });
  if (e.type === "invoice.paid") await paid(o, x.payment_intent);
}
