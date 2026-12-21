// store: the ad store at thebolditalic.com/advertise, and the Orders tab in the admin.
//
//   GET  /store         what's for sale: prices, open dates, maps, call times
//   POST /store         everything a buyer, a writer or Saul does: { a: "order", ... }
//   POST /store/hook    Stripe telling us a payment went through (checked against its signature)
//   POST /store/tick    the ten-minute housekeeping job (service key only)
//
// Deployed without Supabase's own sign-in check because buyers and Stripe have no account here.
// Each action does its own: buyers hold a private order key, Saul's email buttons hold another,
// and everything under "admin" needs the signed-in owner.
// deno-lint-ignore-file no-explicit-any
import { addDays, ADMIN, clock, code, cors, day, daysTo, db, email, env, insert, isCron, isOwner, json, key, limit, link, long, moment, one, order, orderBy, patch, q, rows, rpc, Say, SAUL, SB, settings, short, SVC, text, time, today, usd, whenSaid, words } from "./lib.ts";
import { adBox, adPlain, draftMail, lastDay, mailReady, talkMail, tellSaul } from "./mail.ts";
import { cardOf, checkout, closeSession, connect, connected, heard, invoice, liveMode, payReady, settle } from "./pay.ts";
import { answer, approve, ask, borrow, editor, eventUrl, ghost, gotIt, includedAd, leaveCalendar, locate, move, offer, paidVersion, prep, ran, results, sent, syncDraft, tick, toldSaul, turnDown, undo } from "./run.ts";

// The calendar's own categories, and what a buyer would call them.
const KINDS = [
  { id: "Music", name: "Music" }, { id: "Art & Culture", name: "Theater, art or film" }, { id: "Comedy", name: "Comedy" }, { id: "Food & Drink", name: "Food and drink" },
  { id: "LGBTQ+", name: "LGBTQ+" }, { id: "Festivals", name: "Festival" }, { id: "Community", name: "Community" }, { id: "Events", name: "Something else" },
];
// How many days before a date we stop selling it.
const CLOSES: Record<string, number> = { classified: 3, photo: 7 };
const VISIT_LEAD = 7;
// A photo story and a feature each come with a classified. The buyer writes it after paying, so checkout stays short.
const COMES_WITH_AD = ["photo", "feature"], PAID = ["review", "changes", "approved", "ran", "done"];

// ---------------------------------------------------------------- what's for sale
async function openSlots(kind: "email" | "photo") {
  const lead = CLOSES[kind === "email" ? "classified" : "photo"], out = [];
  for (const s of await rows(`store_slots?kind=eq.${kind}&closed=is.false&ran_at=is.null&run_on=gte.${addDays(today(), lead)}&order=run_on.asc&limit=${kind === "email" ? 4 : 5}`)) {
    // An email takes as many classifieds as people buy (since 2026-12-21), so only a photo story's week can fill up.
    // `left` stays in an email's answer, always 1, for a page somebody opened before that day.
    const left = kind === "email" ? 1 : Math.max(0, s.capacity - await rpc("store_taken", { p_slot: s.id }));
    out.push({ id: s.id, date: s.run_on, label: kind === "email" ? long(s.run_on) : `Week of ${short(s.run_on)}`, spots: kind === "email" ? 0 : s.capacity, left, invoice: daysTo(s.run_on) >= lead + 5 });
  }
  return out;
}
async function callTimes() {
  const c = await settings(), want = await rows("store_call_times?active=is.true"), out: { at: string; label: string }[] = [];
  const taken = new Set((await rows(`store_talks?select=starts_at&how=eq.call&starts_at=gte.${q(new Date().toISOString())}`)).map((t) => +new Date(t.starts_at)));
  const from = c.calls_from > addDays(today(), 2) ? c.calls_from : addDays(today(), 2);
  for (let i = 0; i < 35 && out.length < 4; i++) {
    const d = addDays(from, i), w = new Date(d + "T12:00:00Z").getUTCDay();
    for (const t of want.filter((x) => x.weekday === w).sort((a, b) => a.at < b.at ? -1 : 1)) {
      const at = moment(d, t.at.slice(0, 5));
      if (!taken.has(+at) && out.length < 4) out.push({ at: at.toISOString(), label: `${long(d)}, ${clock(t.at.slice(0, 5))}` });
    }
  }
  return out;
}
async function menu() {
  const upcoming = (view: string) =>
    fetch(`${SB}/rest/v1/${view}?select=slug&sold_out=eq.false&or=(event_date.gte.${today()},end_date.gte.${today()})`, { method: "HEAD", headers: { apikey: SVC, Authorization: `Bearer ${SVC}`, Prefer: "count=exact" } })
      .then((r) => Number((r.headers.get("content-range") || "").split("/")[1]) || 0).catch(() => 0);
  const [c, p, emails, weeks, maps, calls, events, events_la] = await Promise.all([
    settings(), rows("store_products?order=sort"), openSlots("email"), openSlots("photo"), rows("store_maps?select=id,name&active=is.true&order=sort"), callTimes(),
    upcoming("events_public"), upcoming("la_events_public"),
  ]);
  return {
    open: c.is_open, prices: Object.fromEntries(p.map((x) => [x.id, x.price_cents])), off: p.filter((x) => !x.active).map((x) => x.id),
    subscribers: c.subscribers, crowd: { x: c.x_followers, facebook: c.fb_followers, instagram: c.ig_followers, threads: c.threads_followers }, views: c.fb_typical_views, events, events_la,
    emails, weeks, maps, calls, kinds: KINDS, today: today(), visitFrom: addDays(today(), VISIT_LEAD), card: payReady(),
  };
}

// ---------------------------------------------------------------- reading an order form
function pics(v: unknown, need: number, what: string) {
  const list = (Array.isArray(v) ? v : []).slice(0, 5).map((x: any) => ({ url: String(x?.url || ""), w: Math.round(Number(x?.w)) || 0, h: Math.round(Number(x?.h)) || 0 }));
  if (list.some((x) => !x.url.startsWith(`${SB}/storage/v1/object/public/store/o/`) || x.w < 1 || x.h < 1 || /[?#\s"'<>]|\.\./.test(x.url))) throw new Say("One of those photos didn’t upload. Try it again.", 400, "photo");
  if (list.length < need) throw new Say(what, 400, "photo");
  return list;
}
// The form shrinks every photo before it uploads. This makes sure the photo really arrived, is a picture, and is small:
// a listing can't go up with a broken image, and nobody can park a huge file with us. A storage hiccup doesn't block an order.
const PHOTO_MAX = 2 * 1024 * 1024;
async function seen(list: { url: string }[]) {
  for (const p of list) {
    const r = await fetch(p.url, { method: "HEAD", signal: AbortSignal.timeout(8000) }).catch(() => null);
    if (!r || r.status >= 500) continue;
    const size = Number(r.headers.get("content-length") || 0), type = r.headers.get("content-type") || "";
    if (!r.ok || !/^image\/(jpeg|png|webp)/.test(type)) throw new Say("One of those photos didn’t upload. Try it again.", 400, "photo");
    if (size > PHOTO_MAX) throw new Say("One of those photos is too big. Try a smaller one.", 400, "photo");
  }
}
function eventBits(b: any, runOn = "") {
  const starts = day(b.starts, "starts", "When is it?"), ends = day(b.ends, "ends");
  if (ends && ends < starts) throw new Say("The last day is before the first day.", 400, "ends");
  if ((ends || starts) < today()) throw new Say("That date has already passed.", 400, "starts");
  if (daysTo(starts) > 400) throw new Say("That’s more than a year away. Come back closer to the date.", 400, "starts");
  if (runOn && (ends || starts) < runOn) throw new Say(`It’s over before the ${short(runOn)} email goes out. Pick an earlier one.`, 400, "slot");
  if (!KINDS.some((k) => k.id === b.category)) throw new Say("What kind of event is it?", 400, "category");
  return { starts, ends: ends === starts ? "" : ends, time: time(b.time, "time"), venue: text(b.venue, "venue", 120), address: text(b.address, "address", 200, "What’s the address?"), category: b.category, price: text(b.price, "price", 40) };
}
async function readOrder(b: any, fixing = false) {
  const product = String(b.product || ""), name = (max = 120, ask = "What’s it called?") => text(b.name, "name", max, ask);
  const city = b.city === "la" ? "la" : "sf";                             // which calendar it belongs on, or which city's page a bigger order came from
  const slotOf = async (kind: string, ask: string) => {
    const s = /^\d+$/.test(String(b.slot || "")) ? await one(`store_slots?id=eq.${b.slot}&kind=eq.${kind}`) : null;
    if (!s) throw new Say(ask, 400, "slot");
    return s;
  };
  if (product === "listing") return { product, kind: "event", title: name(), photos: pics(b.photos, 1, "Add a photo."), slot: null,
    details: { city, ...eventBits(b), link: link(b.link, "link"), blurb: text(b.blurb, "blurb", 1500, "Tell people what it is.") } };
  if (product === "classified") {
    const s = await slotOf("email", "Pick an email."), blurb = text(b.blurb, "blurb", 500, "Write your ad. You get fifty words."), n = words(blurb);
    if (n > 50) throw new Say(`That’s ${n} words. Cut ${n - 50}.`, 400, "blurb");
    const base = { title: name(90), photos: pics(b.photos, 1, "Add a photo."), slot: s }, url = link(b.link, "link", "Where should the button go?");
    if (b.kind !== "place") return { product, kind: "event", ...base, details: { city, ...eventBits(b, s.run_on), link: url, blurb } };
    // Every place gets the pick on the calendar. A spot on one of our San Francisco maps is extra, when one is open and fits.
    const m = city === "sf" && /^[a-z0-9-]+$/.test(String(b.map || "")) ? await one(`store_maps?id=eq.${b.map}&active=is.true`) : null, address = text(b.address, "address", 200, "What’s the address?");
    if (!m) return { product, kind: "place", ...base, details: { city, address, link: url, blurb } };
    const at = await locate(address);
    if (!at) throw new Say("We can’t find that address. Try the street number and the city.", 400, "address");
    return { product, kind: "place", ...base, details: { city, address, ...at, map: m.id, map_name: m.name, map_path: m.path, link: url, blurb } };
  }
  if (product === "photo") return { product, kind: "place", title: name(), photos: pics(b.photos, 3, "We need three photos."), slot: await slotOf("photo", "Pick a week."),
    details: { city, address: text(b.address, "address", 200, "What’s the address?"), opened: text(b.opened, "opened", 40), story: text(b.story, "story", 5000, "Tell us the good parts."), page: text(b.page, "page", 300) } };
  if (product === "feature") {
    const visit = (n: 1 | 2) => {
      const d = day(b[`d${n}`], `d${n}`, "Pick a date."), t = time(b[`t${n}`], `t${n}`, "What time?");
      if (fixing ? daysTo(d) < 0 : daysTo(d) < VISIT_LEAD) throw new Say(`Give us at least ${VISIT_LEAD} days. ${short(addDays(today(), VISIT_LEAD))} is the soonest.`, 400, `d${n}`);
      if (daysTo(d) > 200) throw new Say("That’s too far out to book. Email Saul and we’ll plan it.", 400, `d${n}`);
      return { [`d${n}`]: d, [`t${n}`]: t, [`d${n}_said`]: `${long(d)}, ${clock(t)}` };
    };
    const a = visit(1), c = visit(2);
    if (a.d1 === c.d2 && a.t1 === c.t2) throw new Say("Those are the same date. Give us two to choose from.", 400, "d2");
    const what = text(b.name, "name", 140, "What should we come see?"), where = text(b.where, "where", 200, "Where is it?");
    return { product, kind: "event", title: what, photos: pics(b.photos, 0, ""), slot: null,
      details: { city, what, where, ...a, ...c, ask: text(b.ask, "ask", 160, "Who should our writer ask for?"), notes: text(b.notes, "notes", 3000), photographer: !!b.photographer } };
  }
  throw new Say("Pick something from the menu first.");
}
// Notes the store keeps inside an order's details. The buyer never typed them, so they ride along when the buyer changes something.
const KEPT = ["asked", "drafts", "card", "edits", "photographer_cents"];
const kept = (d: any) => Object.fromEntries(KEPT.filter((k) => d?.[k] !== undefined && d[k] !== null).map((k) => [k, d[k]]));
const typed = (d: any) => Object.fromEntries(Object.entries(d || {}).filter(([k]) => !KEPT.includes(k)));
// The same thing written the same way, whatever order the database handed its parts back in.
const canon = (v: unknown): string => JSON.stringify(v, (_k, x) => x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x);
// What a buyer can still change by themselves, and why not when they can't. Before we've read it, anything goes.
// Once it's approved, a change waits for Saul and the approved version stays up. Close to the date, and once people are working on it, it's set.
function canChange(o: any): { how: "" | "fix" | "edit"; why: string } {
  const s = o.status, yes = { how: "edit" as const, why: "" }, no = (why: string) => ({ how: "" as const, why });
  if (s === "changes") return { how: "fix", why: "" };
  if (s === "review" || s === "invoiced") return yes;
  if (s === "pending") return no("Finish paying first. You can change anything on the way.");
  if (s === "approved" && o.product === "classified") return daysTo(o.run_on) >= CLOSES.classified ? yes : no(`It goes out ${long(o.run_on)}, so it’s set now. If something is wrong, email ${SAUL}.`);
  if (s === "done" && o.product === "listing") return lastDay(o) >= today() ? yes : no("This one is over, so there’s nothing left to change.");
  if (s === "approved") return no(`We’re already working on this one. To change something, email ${SAUL}.`);
  if (s === "ran" || s === "done") return no(`This one already ran. If something is wrong, email ${SAUL}.`);
  return no("");
}
const dayOf = (iso: string | null) => iso ? today(new Date(iso)) : "";
// What a buyer may see of their own order.
const mine = (o: any) => ({
  code: o.code, product: o.product, kind: o.kind, status: o.status, title: o.title, name: o.buyer_name, email: o.buyer_email, details: typed(o.details), photos: o.photos,
  slot: o.slot_id, run_on: o.run_on, run: o.run_on ? (o.product === "photo" ? `Week of ${short(o.run_on)}` : long(o.run_on)) : "", pay: o.pay_by, total: usd(o.amount_cents), cents: o.amount_cents,
  held: o.hold_until ? long(today(new Date(o.hold_until))) : "", invoice: o.stripe_invoice_url, note: o.status === "changes" ? o.note : "", visit: o.visit, event: eventUrl(o), url: o.run_url, fb: o.fb_url,
  placed: dayOf(o.created_at), paid_on: dayOf(o.paid_at), refunded_on: dayOf(o.refunded_at), card: o.details?.card || null, extra: o.details?.photographer_cents || 0, edits: o.details?.edits || 0, can: canChange(o),
});
// The same, plus how it's tied to its other half. ad: false means it's paid for and nobody has written it yet.
async function whole(o: any) {
  const from = o.parent_id ? await order(o.parent_id) : null, ad = COMES_WITH_AD.includes(o.product) && PAID.includes(o.status) ? await includedAd(o) || false : undefined;
  const up = o.product === "listing" ? await one(`store_orders?select=buyer_key,status,run_on&upgrade_of=eq.${o.id}&status=in.(${PAID.join(",")})&order=created_at.desc`) : null;      // the paid classified this listing became
  return { ...mine(o), can: await canNow(o), from: from ? { key: from.buyer_key, product: from.product } : undefined, ad: ad ? { key: ad.buyer_key, status: ad.status, run: long(ad.run_on) } : ad,
    up: up ? { key: up.buyer_key, status: up.status, run: long(up.run_on) } : undefined };
}
// A listing that became a paid classified shares that classified's spot on the calendar, so it changes there and not here.
async function canNow(o: any) {
  const can = canChange(o);
  if (can.how !== "edit" || o.product !== "listing" || !o.event_slug || !await paidVersion(o)) return can;
  return { how: "" as const, why: "This listing is your classified now. Change the classified and the calendar follows." };
}

// ---------------------------------------------------------------- things anyone can do
const open: Record<string, (b: any, req: Request) => Promise<unknown>> = {
  menu: () => menu(),

  // A one-time address the buyer's browser can send one photo to.
  async upload(b, req) {
    const type = String(b.type || ""), ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as Record<string, string>)[type];
    if (!ext) throw new Say("That file isn’t a photo we can use. Try a JPEG or PNG.", 400, "photo");
    await limit(req, "upload", 40);
    const path = `o/${crypto.randomUUID()}.${ext}`;
    const r = await fetch(`${SB}/storage/v1/object/upload/sign/store/${path}`, { method: "POST", headers: { apikey: SVC, Authorization: `Bearer ${SVC}`, "content-type": "application/json" }, body: "{}" });
    const d = await r.json();
    if (!r.ok) throw new Error(`sign ${r.status}`);
    return { put: `${SB}/storage/v1${d.url}`, url: `${SB}/storage/v1/object/public/store/${path}` };
  },

  async order(b, req) {
    if (b.website) return { ok: true };                                  // a hidden field only robots fill in
    const c = await settings(), host = b.with ? await orderBy("buyer_key", b.with) : null;         // host: the bigger order this classified comes with
    if (b.with) {
      if (!host || !COMES_WITH_AD.includes(host.product) || b.product !== "classified") throw new Say("We can’t find that order.", 404);
      if (!PAID.includes(host.status)) throw new Say(`That ${host.product === "photo" ? "photo story" : "feature"} isn’t paid for, so its classified can’t run yet.`, 409);
      if (await includedAd(host)) throw new Say("You already sent this one in. Check your email.", 409);
    }
    if (!c.is_open && !host) throw new Say("The store is closed right now. Email Saul and he’ll sort you out.", 409);
    const buyer_name = host ? host.buyer_name : text(b.you, "you", 80, "What’s your name?"), buyer_email = host ? host.buyer_email : email(b.email), o = await readOrder(b);
    await seen(o.photos);
    const prices = Object.fromEntries((await rows("store_products")).map((p) => [p.id, p]));
    if (!prices[o.product].active && !host) throw new Say("We’re not selling that one right now. Email Saul.", 409);
    const extra = (o.details as any).photographer ? prices.photographer.price_cents : 0, amount = host ? 0 : prices[o.product].price_cents + extra, free = amount === 0;
    const pay_by = free ? "none" : b.pay === "invoice" ? "invoice" : "card";
    if (!free && !payReady()) throw new Say("Card payments aren’t switched on yet. Email Saul and he’ll take your order.", 409);
    if (o.slot && daysTo(o.slot.run_on) < CLOSES[o.product]) throw new Say("That date just closed. Pick a later one.", 409, "slot");
    let hold: Date | null = null;
    if (pay_by === "card") hold = new Date(Date.now() + 40 * 6e4);
    if (pay_by === "invoice") {
      const by = o.slot ? addDays(o.slot.run_on, -CLOSES[o.product]) : addDays((o.details as any).d1, -4);
      if (daysTo(by) < 5) throw new Say("An invoice takes too long for those dates. Pay by card, or pick later ones.", 409, "pay");
      hold = new Date(Math.min(Date.now() + 7 * 864e5, +moment(by, "17:00")));
    }
    await limit(req, "order", 12);
    if (free && !host) {                                                 // the free listing has no price to slow spam down
      const n = (await rows(`store_orders?select=id&product=eq.listing&buyer_email=eq.${q(buyer_email)}&status=eq.review&limit=6`)).length;
      if (n >= 6) throw new Say("You have six listings waiting for us already. Give us a day to catch up.", 429);
    }
    const old = b.o ? await orderBy("buyer_key", b.o) : null;
    // "Make it a classified", from a free listing's page. Going back from Stripe to change something keeps the tie.
    const grew = o.product !== "classified" || host ? null : b.up ? await orderBy("buyer_key", b.up) : old?.status === "pending" && old.upgrade_of ? await order(old.upgrade_of) : null;
    const base = grew?.product === "listing" && !["declined", "expired", "refunded"].includes(grew.status) ? grew : null;
    if (old?.status === "pending" && old.stripe_session && (await settle(old).catch(() => old)).paid_at) throw new Say("You already paid for this one. Check your email.", 409);
    let row: any;
    for (let i = 0; !row; i++) {
      try {
        [row] = await rpc("store_place", { o: { code: code(), product: o.product, kind: o.kind, status: free ? "review" : pay_by === "card" ? "pending" : "invoiced", title: o.title, buyer_name, buyer_email, details: extra ? { ...o.details, photographer_cents: extra } : o.details, photos: o.photos,
          slot_id: o.slot?.id ?? null, pay_by, amount_cents: amount, hold_until: hold?.toISOString() ?? null, parent_id: host?.id ?? null, buyer_key: key(), saul_key: key(), replaces: old?.status === "pending" ? old.id : null } });
      } catch (e) {
        if (/store_orders_one_included/.test(String(e))) throw new Say("You already sent this one in. Check your email.", 409);
        if (/slot_full/.test(String(e))) throw new Say("Somebody just took the last spot on that date. Pick another one.", 409, "slot");
        if (/slot_gone/.test(String(e))) throw new Say("That date isn’t open anymore. Pick another one.", 409, "slot");
        if (i < 4 && /store_orders_code_key/.test(String(e))) continue;
        throw e;
      }
    }
    if (base) row = await patch("store_orders", `id=eq.${row.id}`, { upgrade_of: base.id }) || row;
    if (old?.status === "pending" && old.stripe_session) await closeSession(old.stripe_session);      // so the first try can't be paid too
    if (free) { await gotIt(row); await toldSaul(row, o.slot?.kind === "photo" ? o.slot.capacity - await rpc("store_taken", { p_slot: o.slot.id }) : null); return { ok: true, o: row.buyer_key }; }
    try {
      if (pay_by === "card") return { ok: true, o: row.buyer_key, go: await checkout(row, extra) };
      await invoice(row, extra, hold!, long(today(hold!)));
      return { ok: true, o: row.buyer_key };
    } catch (e) {                                                        // Stripe said no: give the spot back right away
      await patch("store_orders", `id=eq.${row.id}`, { status: "expired", hold_until: null });
      console.error("stripe", e);
      throw new Say(`Stripe didn’t answer. Nothing was charged. Try again, or email ${SAUL}.`, 502);
    }
  },

  async mine(b) {
    let o = await orderBy("buyer_key", b.o);
    if (!o) throw new Say("We can’t find that order.", 404);
    if (["pending", "invoiced"].includes(o.status)) o = await settle(o).catch(() => o);
    if (b.receipt && o.paid_at && o.stripe_payment && !o.details?.card) o = await cardOf(o).catch(() => o);      // paid before we kept which card it was
    return await whole(o);
  },

  // The buyer fixing what Saul asked about. The date, the price and the product can't change here.
  async fix(b, req) {
    const o = await orderBy("buyer_key", b.o);
    if (!o) throw new Say("We can’t find that order.", 404);
    if (o.status !== "changes") throw new Say("There’s nothing to fix on this one right now.", 409);
    await limit(req, "fix", 20);
    const n = await readOrder({ city: o.details.city, ...b, product: o.product, kind: o.kind, slot: o.slot_id, photographer: o.details.photographer }, true);
    await seen(n.photos);
    const left = o.event_slug && ((n.details as any).city || "sf") !== (o.details.city || "sf");                   // they switched cities, so it comes off the first calendar
    if (left) await leaveCalendar(o);
    const u = await patch("store_orders", `id=eq.${o.id}&status=eq.changes`, { status: "review", title: n.title, photos: n.photos, details: { ...n.details, ...kept(o.details) }, ...(left ? { event_slug: null } : {}) });
    if (u) await toldSaul(u, null, true);
    return { ok: true };
  },

  // The buyer changing their own order from its details page, without being asked. Same limits as a fix: the date we run it, the price and the
  // product stay put. If we already approved it, the change goes back to Saul and the approved version stays up until he says yes.
  async edit(b, req) {
    const o = await orderBy("buyer_key", b.o);
    if (!o) throw new Say("We can’t find that order.", 404);
    const can = await canNow(o);
    if (can.how !== "edit") throw new Say(can.how === "fix" ? "Saul asked for a change on this one. Use the link in his email." : can.why || "This one can’t be changed anymore.", 409);
    await limit(req, "fix", 20);
    const who = o.parent_id ? {} : { buyer_name: text(b.you, "you", 80, "What’s your name?"), buyer_email: email(b.email) };      // an included classified goes by its bigger order's name
    const n = await readOrder({ city: o.details.city, ...b, product: o.product, kind: o.kind, slot: o.slot_id, photographer: o.details.photographer }, true);
    await seen(n.photos);
    const same = canon([n.title, n.photos, n.details]) === canon([o.title, o.photos, typed(o.details)]);
    const live = ["approved", "done"].includes(o.status);                  // we said yes to the old version already
    if (same || !live) {
      const u = await patch("store_orders", `id=eq.${o.id}&status=eq.${o.status}`, { ...who, ...(same ? {} : { title: n.title, photos: n.photos, details: { ...n.details, ...kept(o.details) } }) });
      if (!u) throw new Say("This order just changed on our end. Reload the page and try again.", 409);
      return { ok: true, review: false };
    }
    const left = o.event_slug && ((n.details as any).city || "sf") !== (o.details.city || "sf");                   // they switched cities, so it comes off the first calendar
    if (left) await leaveCalendar(o);
    const u = await patch("store_orders", `id=eq.${o.id}&status=eq.${o.status}`, { ...who, status: "review", title: n.title, photos: n.photos,
      details: { ...n.details, ...kept(o.details), edits: Number(o.details.edits || 0) + 1 }, ...(left ? { event_slug: null } : {}) });
    if (!u) throw new Say("This order just changed on our end. Reload the page and try again.", 409);
    await toldSaul(u, null, "edit");
    if (o.status === "approved" && o.product === "classified") await syncDraft(o.slot_id);      // the old words wait outside the email's draft until Saul has read the new ones
    return { ok: true, review: true };
  },

  async talk(b, req) {
    if (b.website) return { ok: true };
    const how = b.how === "call" ? "call" : "write", t: any = { how, name: text(b.you, "you", 80, "What’s your name?"), email: email(b.email), idea: text(b.idea, "idea", 4000, "Tell him a little about it.") };
    if (b.city === "la") t.idea += "\n\n(From the Los Angeles page.)";
    if (how === "call") {
      t.phone = text(b.phone, "phone", 40, "What number should he call?");
      if ((t.phone.match(/\d/g) || []).length < 10) throw new Say("That phone number looks short.", 400, "phone");
      const pick = (await callTimes()).find((x) => x.at === b.at);
      if (!pick) throw new Say("That time just went. Pick another one.", 409, "at");
      t.starts_at = pick.at;
    }
    await limit(req, "talk", 6);
    const row = await insert("store_talks", t).catch((e) => { if (/store_talks_one_call/.test(String(e))) throw new Say("That time just went. Pick another one.", 409, "at"); throw e; });
    await talkMail(row);
    return { ok: true, when: row.starts_at ? whenSaid(row.starts_at) : "" };
  },

  // A writer or photographer looking at an offer, then answering it.
  async offer(b) {
    const f = /^[\w-]{30,60}$/.test(String(b.w || "")) ? await one(`store_offers?key=eq.${b.w}`) : null, o = f && await order(f.order_id);
    if (!f || !o) throw new Say("We can’t find that offer.", 404);
    const who = await one(`store_people?id=eq.${f.person_id}`), d = o.details;
    if (b.yes !== undefined) { const u = await answer(f, !!b.yes, b.choice === 2 ? 2 : 1); return { ok: true, yes: !!b.yes, visit: u.visit }; }
    return { status: f.status, role: f.role, fee: usd(f.fee_cents), name: who.name, title: o.title, what: d.what, where: d.where, d1: d.d1_said, d2: d.d2_said, ask: d.ask, notes: d.notes, visit: o.visit, off: o.status !== "approved" };
  },

  // Saul, from the buttons in his email. The key only works for that one order.
  async review(b) {
    const o = await orderBy("saul_key", b.k);
    if (!o) throw new Say("We can’t find that order.", 404);
    if (!b.act) return { ...await whole(o), buyer: o.buyer_name, fee: o.fee_cents ? usd(o.fee_cents) : "" };
    return { ...mine(await decide(o, b)), done: b.act };
  },
};
async function decide(o: any, b: any) {
  const note = text(b.note, "note", 2000);
  if (b.act === "approve") return await approve(o);
  if (b.act === "ask") return await ask(o, note);
  if (b.act === "refund") return await turnDown(o, note);
  throw new Say("Pick an answer.");
}

// ---------------------------------------------------------------- the Orders tab
const storySlug = (url: string) => { const u = new URL(url); if (!/(^|\.)thebolditalic\.com$/.test(u.hostname)) throw new Say("That has to be a story on thebolditalic.com.", 400, "url"); return u.pathname.replace(/^\/|\/$/g, "").split("/").pop() || ""; };
const admin: Record<string, (b: any, o: any) => Promise<unknown>> = {
  // Opening the Orders tab also finishes connecting Stripe, so a wrong key says so right away.
  async health() {
    let said = "";
    await connect().catch((e) => { said = (e as Error).message.replace(/^Stripe: /, ""); });
    const hook = await connected(), stuck = await rows("store_mail?select=id,error&status=in.(queued,failed)&order=created_at.desc&limit=100");
    return { stripe: payReady(), live: liveMode(), hook, said, mail: mailReady(), waiting: stuck.length, trouble: stuck.find((m) => m.error)?.error || "", ghost: !!env("GHOST_ADMIN_KEY") };
  },
  // A hello to Saul, so he can see that email works.
  async hello() {
    if (!mailReady()) throw new Say("The store doesn’t have its Resend key yet.", 409);
    const tag = `hello:${Date.now()}`;
    await tellSaul(tag, "Your ad store can email you", [{ p: "That’s all this is. Order alerts come from this same address, with buttons to approve, ask for a change or refund." }, { btn: "Open Orders", url: `${ADMIN}/orders` }]);
    const m = await one(`store_mail?select=status,error&tag=eq.${q(tag)}`);
    if (m?.status !== "sent") { await db(`store_mail?tag=eq.${q(tag)}`, "DELETE"); throw new Say(`It didn’t go through. The email service said: ${m?.error || "nothing"}`, 502); }
    return { ok: true };
  },
  act: async (b, o) => await decide(o, b),
  move: async (b, o) => await move(o, Number(b.slot)),
  prep: async (b) => await prep(Number(b.slot)),
  sent: async (b) => await sent(Number(b.slot), link(b.url, "url")),
  ad: (_b, o) => Promise.resolve({ ghost: adBox(o), rich: adPlain(o) }),
  async offer(b, o) {
    const who = await one(`store_people?id=eq.${Number(b.person) || 0}`), c = await settings();
    if (!who) throw new Say("Pick somebody first.");
    return await offer(o, who, b.fee ? Math.round(Number(b.fee) * 100) : who.role === "writer" ? c.writer_fee_cents : c.photographer_fee_cents, key());
  },
  async draft(b, o) {
    const t = text(b.text, "text", 12000), url = link(b.url, "url"), n = Number(o.details.drafts || 0) + 1;
    if (!t && !url) throw new Say("Paste the draft or a link to it.", 400, "text");
    if (o.status !== "approved") throw new Say("Approve it first.", 409);
    await draftMail(o, t, url, n);
    return await patch("store_orders", `id=eq.${o.id}`, { step: "draft", details: { ...o.details, drafts: n } });
  },
  // The story's headline and picture, for drawing its banner.
  async story(b) {
    const s = storySlug(link(b.url, "url", "Paste the story’s link."));
    const p = (await ghost("GET", `posts/slug/${q(s)}/`).catch(() => ({}))).posts?.[0];
    if (!p) throw new Say("We can’t find that story.", 404, "url");
    if (p.status !== "published") throw new Say("That story isn’t published yet.", 409, "url");
    return { title: p.title, url: p.url, image: p.feature_image ? await borrow(p.feature_image) : "" };
  },
  // It's up. Photo stories need the Facebook post; features need the story, and may bring a banner.
  async ran(b, o) {
    if (o.product === "classified") return await ran(o, link(b.url, "url"));
    const fb_url = link(b.fb, "fb", o.product === "photo" ? "Which post is it?" : "");
    if (o.product === "photo") return await ran(o, fb_url, { fb_url });
    const url = link(b.url, "url", "Paste the story’s link."), more: any = { fb_url: fb_url || null };
    storySlug(url);
    more.pin = { title: text(b.headline, "headline", 200) || o.title, meta: "A sponsored story from The Bold Italic", category: null, image_url: String(b.image || "").startsWith(`${SB}/storage/v1/object/public/store/`) ? b.image : o.photos[0]?.url || null };
    if (b.banner?.url) {
      const [img] = pics([b.banner], 1, ""), now = new Date();
      more.banner_id = (await insert("banners", { name: `${o.title} (${o.code})`, creative_url: img.url, natural_width: img.w, natural_height: img.h, destination_url: url, alt_text: `Sponsored: ${o.title}`, disclosure_label: "Sponsored", is_active: true, start_at: now.toISOString(), end_at: new Date(+now + 14 * 864e5).toISOString(), placement_paragraph: 2 })).id;
    }
    return await ran(o, url, more);
  },
  // The last few Facebook posts, so Saul can point at the right one.
  posts: async () => (await rows("analytics_posts?select=permalink,text,date,views&channel=eq.facebook&order=date.desc&limit=25")).map((p) => ({ ...p, text: String(p.text || "").slice(0, 90) })),
  fb: async (b, o) => await patch("store_orders", `id=eq.${o.id}`, { fb_url: link(b.fb, "fb", "Which post is it?") }),
  results: async (b, o) => b.hold !== undefined ? await patch("store_orders", `id=eq.${o.id}`, { results_hold: !!b.hold }) : o.ran_at ? await results(o, true) : Promise.reject(new Say("It hasn’t run yet.", 409)),
  editor: (b) => Promise.resolve({ url: editor(String(b.id)) }),
};
const ONE = new Set(["act", "move", "ad", "offer", "draft", "ran", "fb", "results"]);      // these need an order

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const path = new URL(req.url).pathname.replace(/^.*\/store/, "").replace(/\/$/, "");
  try {
    if (req.method === "GET" && !path) return json(await menu(), 200, { "cache-control": "public, max-age=20" });
    if (req.method !== "POST") return json({ error: "POST only" }, 405);
    if (path === "/hook") { await heard(req, async (o) => { await undo(o); }); return json({ ok: true }); }
    if (path === "/tick") return await isCron(req) ? json(await tick()) : json({ error: "No." }, 401);
    const b = await req.json().catch(() => ({})), a = String(b.a || "");
    if (a.startsWith("admin.")) {
      const name = a.slice(6);
      if (!Object.hasOwn(admin, name)) return json({ error: "No such action." }, 400);
      if (!await isOwner(req)) return json({ error: "Sign in to the admin first." }, 401);
      const o = ONE.has(name) ? await order(String(b.id || "")) : null;
      if (ONE.has(name) && !o) return json({ error: "We can’t find that order." }, 404);
      return json(await admin[name](b, o));
    }
    if (!Object.hasOwn(open, a)) return json({ error: "No such action." }, 400);
    return json(await open[a](b, req));
  } catch (e) {
    if (e instanceof Say) return json({ error: e.message, field: e.field }, e.status);
    console.error(path || "store", e);
    return json({ error: `Something broke on our end. Try again, or email ${SAUL}.` }, 500);
  }
});
