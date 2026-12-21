// Every email the store sends, and the ad box that goes in the newsletter.
// deno-lint-ignore-file no-explicit-any
import { addDays, calendar, clock, env, esc, insert, isLA, long, order, patch, rows, pageFor, SAUL, settings, shop, short, SITE, span, today, usd, whenSaid } from "./lib.ts";

const SERIF = "'Playfair Display',Georgia,'Times New Roman',serif";
const BODY = "Georgia,'Times New Roman',serif";
const UI = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
const INK = "#1e1b1b", CREAM = "#fff6e6", TEXT = "#3b3a3a", MUTE = "#6b6360", LINE = "#d3c5ac";
const LOGO = "https://www.thebolditalic.com/content/images/2025/11/TBI-Logo.png";

export const WHAT: Record<string, string> = { listing: "listing", classified: "classified", photo: "photo story", feature: "feature" };
export const PAGE: Record<string, string> = { listing: "listing", classified: "classified", photo: "photo-story", feature: "feature" };
export const first = (o: any) => String(o.buyer_name || "").split(/\s+/)[0] || "there";
export const runs = (o: any) => o.product === "photo" ? `the week of ${short(o.run_on)}` : o.run_on ? long(o.run_on) : "";
export const lastDay = (o: any) => o.details.ends || o.details.starts || "";
export const tracked = (o: any) => o.link_slug ? `https://tbi.fyi/${o.link_slug}` : o.details.link;

// ---------------------------------------------------------------- the ad itself
export function adMeta(o: any) {
  const d = o.details;
  if (o.kind === "place") return d.address;
  return span(d.starts, d.ends) + (d.time && !d.ends ? `, ${clock(d.time)},` : "") + (d.venue ? ` at ${d.venue}` : "");
}
export const adButton = (o: any) => o.kind === "place" ? "Take a look" : /^free$/i.test(o.details.price || "") ? "More info" : "Get tickets";
// Inline styles only, so it looks the same in Gmail, Apple Mail, the Ghost editor and on the site, where the theme
// restyles every <p> and table cell: hence divs, and cells that switch the theme's borders and centering back off.
// The odd width on the words is a switch: beside the picture when there is room, below it at full width on a phone.
const BARE = "border:0;border-radius:0;background:transparent;text-align:left;";
export function adBox(o: any) {
  const url = esc(tracked(o)), img = esc((o.photos[1] || o.photos[0])?.url || "");          // the second cut is the square one
  return `<!-- tbi-ad:${o.code} --><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 24px;border:1px solid ${INK};border-radius:14px;border-collapse:separate;background:${CREAM};box-shadow:none;text-align:left"><tr style="border:0"><td style="${BARE}padding:16px 18px 18px">`
    + `<div style="margin:0 0 14px;font-family:${UI};font-size:12px;line-height:1.35"><span style="display:inline-block;padding:4px 12px;border:1px solid ${INK};border-radius:20px;background:#f9e2af;font-weight:700;color:${INK}">Classified, sponsored</span></div>`
    + `<div style="display:inline-block;width:148px;margin:0 16px 12px 0;vertical-align:top"><a href="${url}" style="display:block;padding:0;background-image:none;text-decoration:none"><img src="${img}" width="148" alt="${esc(o.title)}" style="display:block;width:148px;max-width:148px;height:auto;margin:0;border:0;border-radius:10px;box-shadow:none"></a></div>`
    + `<div style="display:inline-block;width:calc((440px - 100%) * 999);min-width:calc(100% - 172px);max-width:100%;vertical-align:top"><div style="margin:0;font-family:${SERIF};font-size:18px;font-weight:800;line-height:1.25;color:${INK}">${esc(o.title)}</div><div style="margin:4px 0 8px;font-family:${UI};font-size:13px;line-height:1.4;color:${MUTE}">${esc(adMeta(o))}</div><div style="margin:0 0 12px;font-family:${BODY};font-size:15px;line-height:1.5;color:${TEXT}">${esc(o.details.blurb)}</div><a href="${url}" style="display:inline-block;padding:9px 22px;border-radius:30px;background-color:#a6e3a1;background-image:none;font-family:${UI};font-size:14px;font-weight:600;line-height:1.3;color:${INK};text-decoration:none">${adButton(o)}</a></div>`
    + `</td></tr></table>`;
}
// Plain headings, text and links, for pasting into Substack.
export const adPlain = (o: any) => `<p><em>Classified, sponsored</em></p><p><img src="${esc((o.photos[1] || o.photos[0])?.url || "")}" alt="${esc(o.title)}"></p><h3>${esc(o.title)}</h3><p>${esc(adMeta(o))}</p><p>${esc(o.details.blurb)}</p><p><a href="${esc(tracked(o))}">${adButton(o)}</a></p>`;

// ---------------------------------------------------------------- building blocks
type Block =
  | { h: string } | { p: string } | { quote: string } | { ad: any } | { pics: any[] }
  | { btn: string; url: string; line?: boolean } | { facts: [string, string][] } | { num: number; of: string } | { small: string };
// Text may hold [words](https://link). Everything else is escaped.
const rich = (s: string) => esc(s).replace(/\[([^\]]+)\]\((https?:[^)\s]+|mailto:[^)\s]+)\)/g, `<a href="$2" style="color:${INK};text-decoration:underline">$1</a>`).replace(/\n/g, "<br>");
const bare = (s: string) => s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, "$1 ($2)");
function html(title: string, blocks: Block[]) {
  const out = blocks.map((b) => {
    if ("h" in b) return `<h1 style="margin:0 0 12px;font-family:${SERIF};font-size:23px;font-weight:800;line-height:1.25;color:${INK}">${rich(b.h)}</h1>`;
    if ("p" in b) return `<p style="margin:0 0 16px;font-family:${BODY};font-size:17px;line-height:1.55;color:${TEXT}">${rich(b.p)}</p>`;
    if ("small" in b) return `<p style="margin:0 0 12px;font-family:${BODY};font-size:15px;line-height:1.5;color:${MUTE}">${rich(b.small)}</p>`;
    if ("quote" in b) return `<p style="margin:0 0 18px;padding:14px 18px;border:1px solid ${LINE};border-radius:10px;background:#ffffff;font-family:${BODY};font-size:17px;line-height:1.55;color:${INK}">${rich(b.quote)}</p>`;
    if ("ad" in b) return adBox(b.ad);
    if ("pics" in b) return `<p style="margin:0 0 16px">${b.pics.map((x) => `<a href="${esc(x.url)}"><img src="${esc(x.url)}" width="150" alt="" style="display:inline-block;width:150px;height:auto;margin:0 6px 6px 0;border:0;border-radius:8px"></a>`).join("")}</p>`;
    if ("btn" in b) return `<p style="margin:0 0 12px"><a href="${esc(b.url)}" style="display:inline-block;padding:11px 24px;border:1px solid ${INK};border-radius:100px;background:${b.line ? CREAM : INK};font-family:${SERIF};font-size:16px;font-weight:700;line-height:1.2;color:${b.line ? INK : CREAM};text-decoration:none">${esc(b.btn)}</a></p>`;
    if ("num" in b) return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${LINE}"><tr><td width="130" style="width:130px;padding:12px 0;font-family:${SERIF};font-size:24px;font-weight:800;line-height:1.2;color:${INK}">${b.num.toLocaleString("en-US")}</td><td style="padding:12px 0;font-family:${BODY};font-size:17px;line-height:1.45;color:${TEXT}">${esc(b.of)}</td></tr></table>`;
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px;border-bottom:1px solid ${LINE}">${b.facts.filter((f) => f[1]).map(([k, v]) => `<tr><td valign="top" width="130" style="width:130px;padding:9px 12px 9px 0;border-top:1px solid ${LINE};font-family:${UI};font-size:14px;line-height:1.45;color:${MUTE}">${esc(k)}</td><td valign="top" style="padding:9px 0;border-top:1px solid ${LINE};font-family:${UI};font-size:15px;line-height:1.45;color:${INK}">${rich(v)}</td></tr>`).join("")}</table>`;
  }).join("\n");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head><body style="margin:0;padding:0;background:${CREAM}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${CREAM}"><tr><td align="center" style="padding:26px 18px 40px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px"><tr><td align="center" style="padding:0 0 22px"><a href="https://www.thebolditalic.com/"><img src="${LOGO}" width="200" alt="The Bold Italic" style="display:block;width:200px;height:auto;border:0"></a></td></tr><tr><td>${out}</td></tr></table></td></tr></table></body></html>`;
}
const plain = (blocks: Block[]) => blocks.map((b) =>
  "h" in b ? b.h : "p" in b ? bare(b.p) : "small" in b ? bare(b.small) : "quote" in b ? `"${bare(b.quote)}"`
  : "ad" in b ? `${b.ad.title}\n${adMeta(b.ad)}\n${b.ad.details.blurb}\n${tracked(b.ad)}`
  : "pics" in b ? b.pics.map((x) => x.url).join("\n") : "btn" in b ? `${b.btn}: ${b.url}` : "num" in b ? `${b.num.toLocaleString("en-US")} ${b.of}`
  : b.facts.filter((f) => f[1]).map(([k, v]) => `${k}: ${bare(v)}`).join("\n")).join("\n\n");

// ---------------------------------------------------------------- the outbox
// `tag` is unique, so the same email can never go out twice. If sending fails, the next tick tries again.
export async function send(tag: string, to: string, subject: string, blocks: Block[], more: { order?: string; replyTo?: string; ics?: string } = {}) {
  const row = await insertOnce({ tag, to_email: to, subject, html: html(subject, blocks), plain: plain(blocks), order_id: more.order || null, reply_to: more.replyTo || SAUL, ics: more.ics || null });
  if (row) await push(row);
}
async function insertOnce(row: any) {
  try { return await insert("store_mail", row); } catch (e) { if (/duplicate key/.test(String(e))) return null; throw e; }
}
export const mailReady = () => !!env("RESEND_API_KEY");
export async function push(m: any) {
  if (!mailReady()) return false;
  const c = await settings();
  try {
    const go = () => fetch((env("RESEND_API_BASE") || "https://api.resend.com") + "/emails", {
      method: "POST", signal: AbortSignal.timeout(15000),
      headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json", "Idempotency-Key": m.tag },
      body: JSON.stringify({
        from: c.from_email, to: [m.to_email], reply_to: m.reply_to, subject: m.subject, html: m.html, text: m.plain,
        ...(m.ics ? { attachments: [{ filename: "invite.ics", content: btoa(unescape(encodeURIComponent(m.ics))), content_type: "text/calendar; charset=utf-8; method=REQUEST" }] } : {}),
      }),
    });
    let r = await go();
    if (r.status === 429) { await new Promise((ok) => setTimeout(ok, 1200)); r = await go(); }       // the service takes only a few a second
    const d = await r.json().catch(() => ({}));
    // A bad key or an unverified address is a setup problem, not this email's fault. It waits as long as it takes.
    if (!r.ok) throw Object.assign(new Error(d.message || `email service ${r.status}`), { setup: [401, 403, 429].includes(r.status) });
    await patch("store_mail", `id=eq.${m.id}`, { status: "sent", sent_at: new Date().toISOString(), provider_id: d.id || null, tries: m.tries + 1, error: null });
    return true;
  } catch (e) {
    const tries = m.tries + ((e as any).setup ? 0 : 1);
    await patch("store_mail", `id=eq.${m.id}`, { tries, error: String((e as Error).message || e).slice(0, 300), status: tries >= 20 ? "failed" : "queued" });
    return false;
  }
}
export async function flush() {
  if (!mailReady()) return 0;
  let n = 0;
  for (const m of await rows("store_mail?status=eq.queued&order=created_at.asc&limit=20")) if (await push(m)) n++;
  return n;
}

// ---------------------------------------------------------------- to Saul
const review = (o: any, go = "") => `${SITE}/advertise/review?k=${o.saul_key}${go ? "#" + go : ""}`;
export function facts(o: any): [string, string][] {
  const d = o.details, rowsOut: [string, string][] = [];
  const add = (k: string, v: any) => v && rowsOut.push([k, String(v)]);
  if (o.product === "listing" || o.product === "classified") {
    if (o.kind === "place") { add("Address", d.address); add("Map", d.map_name); }
    else { add("When", span(d.starts, d.ends) + (d.time ? `, ${clock(d.time)}` : "")); add("Where", [d.venue, d.address].filter(Boolean).join(", ")); add("Kind", d.category); add("Price", d.price); }
    add("Link", d.link); add("Calendar", isLA(o) ? "Los Angeles" : "");
  }
  if (o.product === "photo") { add("Address", d.address); add("Opened", d.opened); add("Facebook page", d.page); add("The good parts", d.story); }
  if (o.product === "feature") { add("What", d.what); add("Where", d.where); add("First choice", d.d1_said); add("Second choice", d.d2_said); add("Ask for", d.ask); add("Notes", d.notes); add("Photographer", d.photographer ? "Yes" : "No"); }
  if (o.product === "photo" || o.product === "feature") add("City", isLA(o) ? "Los Angeles" : "");
  return rowsOut;
}
// again: true when the buyer fixed what Saul asked for; "edit" when they changed something on their own that he had already approved.
export async function toldSaul(o: any, left: number | null, again: boolean | "edit" = false) {
  const c = await settings(), w = WHAT[o.product], paid = o.amount_cents > 0, from = o.parent_id ? await order(o.parent_id) : null;
  const edit = again === "edit", up = o.product === "listing" ? "on the calendar" : "where it is";
  const head = edit ? `Changed: ${o.title}` : again ? `Fixed: ${o.title}` : paid ? `Paid: ${w}, ${usd(o.amount_cents)}` : from ? `Classified to read: ${o.title}` : `Free listing: ${o.title}`;
  const want = o.product === "listing" ? `${o.buyer_name} would like this on the ${isLA(o) ? "Los Angeles " : ""}calendar.`
    : o.product === "feature" ? `${o.buyer_name} wants a writer at ${o.title}.${isLA(o) ? " It’s in Los Angeles, so you’ll need somebody down there." : ""}`
    : `${o.buyer_name} wants ${runs(o)}.${left === null ? "" : left < 0 ? " Careful: that date is already full, because this payment came in late. Move it or refund it." : left === 0 && o.product === "classified" ? " That’s the last spot in that email." : ""}${from ? ` It came with their ${WHAT[from.product]}.` : ""}${!isLA(o) ? "" : o.product === "classified" ? " It’s for the Los Angeles calendar." : " It’s in Los Angeles."}`;
  await send(`${o.id}:saul:${again ? (edit ? "edit:" : "fixed:") + Date.now() : "new"}`, c.alert_email, head, [
    { h: head }, { p: edit ? `${o.buyer_name} changed their ${w} after you approved it. The version you approved stays ${up} until you approve this one.${o.product === "classified" ? ` It’s out of the ${long(o.run_on)} email until you do.` : ""}` : again ? `${o.buyer_name} made the change you asked for.` : want },
    ...(o.product === "classified" ? [{ ad: o } as Block] : []),
    ...(o.product === "classified" ? [] : [{ facts: facts(o) } as Block]),
    ...(o.product === "listing" ? [{ quote: o.details.blurb } as Block] : []),
    ...(o.product !== "classified" && o.photos.length ? [{ pics: o.photos } as Block] : []),
    { btn: "Approve it", url: review(o, "approve") },
    { btn: "Ask for a change", url: review(o, "ask"), line: true },
    { btn: paid ? `Turn it down, refund ${usd(o.amount_cents)}` : "Turn it down", url: review(o, "refund"), line: true },
    { small: "Nothing runs until you approve it." },
  ], { order: o.id, replyTo: o.buyer_email });
}
export async function tellSaul(tag: string, subject: string, blocks: Block[], more: { order?: string; replyTo?: string; ics?: string } = {}) {
  const c = await settings();
  await send(tag, c.alert_email, subject, [{ h: subject }, ...blocks], more);
}

// ---------------------------------------------------------------- to buyers
const orderPage = (o: any) => pageFor("order", o.buyer_key, o);
const adPage = (o: any) => pageFor("ad", o.buyer_key, o);                      // where a classified that came with something gets written
const ourCal = (o: any) => isLA(o) ? "our Los Angeles calendar" : "our calendar", onMap = (o: any) => o.details.map_name ? ` Your pin goes on our ${o.details.map_name} too.` : "";
const toBuyer = (o: any, tag: string, subject: string, blocks: Block[]) => send(`${o.id}:${tag}`, o.buyer_email, subject, blocks, { order: o.id });

export const gotIt = (o: any) => toBuyer(o, "got", o.product === "listing" ? `We have your listing: ${o.title}` : o.parent_id ? `We have your classified: ${o.title}` : `You’re booked: ${o.title}`, [
  { h: o.product === "listing" || o.parent_id ? "Got it." : "You’re booked." },
  { p: `Hi, ${first(o)}. ` + (o.product === "listing" ? `We’ll look over ${o.title} and write back when it’s on the calendar.`
    : o.product === "classified" ? `Your classified runs ${runs(o)}. We read every ad before it goes out. If something needs fixing, we’ll write to you.`
    : o.product === "photo" ? `Your photo story runs ${runs(o)}. In a few days you’ll get a draft so you can fix any facts.`
    : `A writer is coming to see ${o.title}. Within three business days we’ll confirm one of your two dates and introduce you.`) },
  ...(o.amount_cents ? [{ p: `You paid ${usd(o.amount_cents)}. Your receipt comes separately, from Stripe.` } as Block] : []),
  ...(o.product === "photo" || o.product === "feature" ? [{ p: "Two more things come with this: a classified in our email, and a pinned editor’s pick on our calendar. Write one ad and we’ll use it for both. It’s a photo, forty words and a button, and it takes about two minutes." } as Block, { btn: "Write your classified", url: adPage(o) } as Block] : []),
  { btn: "See your order", url: orderPage(o), line: true },
  { small: "Questions? Reply to this and you’ll get Saul." },
]);
export const adNudge = (o: any, n: 1 | 2) => toBuyer(o, `ad:${n}`, n === 1 ? `You still have a classified: ${o.title}` : `Last nudge about your classified: ${o.title}`, [
  { h: n === 1 ? "You still have a classified." : "Last nudge." },
  { p: `Hi, ${first(o)}. ` + (n === 1 ? `A spot in our email and a pinned editor’s pick on our calendar came with your ${WHAT[o.product]}, and you haven’t used them yet. One ad covers both: a photo, forty words and a button.` : `The classified that came with your ${WHAT[o.product]} is still waiting for its forty words, and so is your pinned editor’s pick. We won’t ask again, but the link keeps working.`) },
  { btn: "Write your classified", url: adPage(o) }, { small: "Questions? Reply to this and you’ll get Saul." },
]);
export const invoiced = (o: any, by: string) => toBuyer(o, "invoice", `Your invoice for ${o.title}`, [
  { h: "Your date is held." },
  { p: `Hi, ${first(o)}. We’re holding ${runs(o) || "your spot"} for you until ${by}. Pay the ${usd(o.amount_cents)} invoice before then and it’s yours.` },
  { btn: "Pay the invoice", url: o.stripe_invoice_url }, { btn: "See your order", url: orderPage(o), line: true },
  { small: "Questions? Reply to this and you’ll get Saul." },
]);
export const lapsed = (o: any) => toBuyer(o, "lapsed", `We let your date go: ${o.title}`, [
  { h: "We let your date go." },
  { p: `Hi, ${first(o)}. The ${usd(o.amount_cents)} invoice wasn’t paid in time, so ${runs(o) || "the spot"} is open again and you don’t owe anything. Still want in? Pick another date.` },
  { btn: "Pick another date", url: `${shop(o)}#${PAGE[o.product]}` },
]);
export const approvedMail = (o: any, eventUrl: string) => toBuyer(o, "approved", o.product === "listing" ? `You’re on the calendar: ${o.title}` : o.parent_id ? `Your classified is approved: ${o.title}` : `Approved: ${o.title}`, o.product === "listing" ? [
  { h: "You’re on the calendar." }, { p: `Hi, ${first(o)}. [${o.title}](${eventUrl}) is up.` }, { btn: "See your listing", url: eventUrl },
  { p: "Want more people to see it? A classified puts the same event in our email and pins it to the top of the calendar." },
  { btn: "Book a classified", url: `${shop(o)}#classified`, line: true },
] : o.product === "classified" ? [
  { h: "You’re in." },
  { p: `Hi, ${first(o)}. ${o.title} goes out in our email on ${runs(o)}.` },
  { p: o.kind === "place" ? `The same day, it goes to the top of [${ourCal(o)}](${calendar(o)}) as a pinned editor’s pick, and it stays for a month.${onMap(o)}`
    : `It’s [on ${ourCal(o)}](${eventUrl}) now. On ${short(o.run_on)} it moves to the top as a pinned editor’s pick and stays there ${lastDay(o) <= addDays(o.run_on, 30) ? "until it’s over" : "for a month"}.` },
  { p: "A week after it runs, we’ll send you the numbers." },
] : o.product === "photo" ? [
  { h: "We’re writing it." }, { p: `Hi, ${first(o)}. Your photo story runs ${runs(o)}. Saul will send you a draft before then so you can fix any facts.` },
] : [
  { h: "We’re finding your writer." }, { p: `Hi, ${first(o)}. We’re matching ${o.title} with the right person now. We’ll confirm one of your dates within three business days of your order, or you get your money back.` },
]);
export const askChange = (o: any, note: string, n: number) => toBuyer(o, `ask:${n}`, `One thing to fix: ${o.title}`, [
  { h: "One thing to fix." }, { p: `Hi, ${first(o)}. Saul read your ${WHAT[o.product]} and has a note:` }, { quote: note },
  { p: o.run_on ? `${runs(o).replace(/^the week/, "The week")} is still yours.` : "Your order is still in." }, { btn: "Fix it", url: pageFor("fix", o.buyer_key, o) },
]);
export const turnedDown = async (o: any, note: string) => {
  const from = o.parent_id ? await order(o.parent_id) : null;
  if (from) return await toBuyer(o, "no", `About your classified: ${o.title}`, [
    { h: "We need a different ad." }, { p: `Hi, ${first(o)}. We can’t run this one, but you still have a classified coming. Send us another whenever you’re ready.` },
    ...(note ? [{ quote: note } as Block] : []), { btn: "Write another one", url: adPage(from) }, { small: "Questions? Reply to this and you’ll get Saul." },
  ]);
  return await toBuyer(o, "no", o.amount_cents ? `Your money is on its way back: ${o.title}` : `About your listing: ${o.title}`, [
  { h: o.amount_cents ? `We’ve refunded your ${usd(o.amount_cents)}.` : "This one isn’t for us." },
  { p: `Hi, ${first(o)}. ` + (o.amount_cents ? `We won’t be running ${o.title}, so all of your money is on its way back. It usually shows up in five to ten days.` : `Thanks for sending ${o.title}. It’s not a fit for our calendar, so we won’t be running it.`) },
    ...(note ? [{ quote: note } as Block] : []), { small: "Questions? Reply to this and you’ll get Saul." },
  ]);
};
export const moved = (o: any) => toBuyer(o, `moved:${o.run_on}:${Date.now()}`, `New date: ${o.title}`, [
  { h: "You have a new date." }, { p: `Hi, ${first(o)}. ${o.title} now runs ${runs(o)}. Nothing else changes.` }, { btn: "See your order", url: orderPage(o), line: true },
]);
export const ranMail = (o: any, eventUrl: string) => toBuyer(o, "ran", `${o.parent_id ? "Your classified is out" : "It’s out"}: ${o.title}`, [
  { h: "It’s out." },
  { p: `Hi, ${first(o)}. ` + (o.product === "classified" ? (o.run_url ? `Your classified is in [today’s email](${o.run_url}).` : "Your classified went out in today’s email.") + ` ${o.title} is pinned to the top of [${ourCal(o)}](${calendar(o)}) too.${o.details.map_name ? ` Your pin is on our ${o.details.map_name} as well.` : ""}`
    : o.product === "photo" ? `Your photo story is [up on our Facebook page](${o.run_url}). It’s going up on X, Instagram and Threads too.` : `Your story is up: [read it here](${o.run_url}). Our list is getting it too.`) },
  ...(o.product === "feature" && o.fb_url ? [{ p: `The photo story is [on Facebook](${o.fb_url}).` } as Block] : []),
  ...(o.product !== "classified" ? [{ btn: "See it", url: o.run_url } as Block] : eventUrl ? [{ btn: "See your page", url: eventUrl, line: true } as Block] : []),
  { p: "We’ll send you the numbers in a week." },
]);
export const draftMail = (o: any, text: string, url: string, n: number) => toBuyer(o, `draft:${n}`, `Your draft: ${o.title}`, [
  { h: "Here’s your draft." },
  { p: `Hi, ${first(o)}. Read it for facts: names, dates, prices, spellings. ${o.product === "feature" ? "The opinions are the writer’s." : ""} Reply with anything we got wrong, or just tell us it’s good.`.replace(/\s+/g, " ") },
  ...(text ? [{ quote: text } as Block] : []), ...(url ? [{ btn: "Read the draft", url } as Block] : []),
]);
export const numbers = (o: any): Block[] => {
  const r = o.results || {}, out: Block[] = [];
  const add = (n: any, many: string, single: string) => Number(n) > 0 && out.push({ num: Number(n), of: Number(n) === 1 ? single : many });
  const to = o.kind === "place" ? "to you" : "to your tickets";
  add(r.readers, "people read the story", "person read the story"); add(r.fb_views, "views on Facebook", "view on Facebook"); add(r.fb_reactions, "reactions there", "reaction there");
  add(r.fb_comments, "comments", "comment"); add(r.fb_shares, "shares", "share"); add(r.clicks, `people clicked through ${to}`, `person clicked through ${to}`);
  add(r.page_views, "people looked at your page on our calendar", "person looked at your page on our calendar"); add(r.banner_clicks, "clicks on your banners", "click on your banners");
  return out;
};
export const resultsBlocks = (o: any): Block[] => [
  { h: `Your ${WHAT[o.product]} ran. Here’s how it did.` },
  { p: `Hi, ${first(o)}. ${o.title} ran ${long(today(new Date(o.ran_at)))}.${o.product === "classified" && o.pin_until_said ? ` It’s still pinned to the top of the calendar until ${o.pin_until_said}.` : ""}` },
  ...numbers(o),
  { p: " " }, { btn: "Book another", url: shop(o) },
  { small: "Questions? Reply to this and you’ll get Saul." },
];
export const resultsMail = (o: any) => toBuyer(o, "results", `${o.parent_id ? "Your classified’s numbers" : "Your numbers"}: ${o.title}`, resultsBlocks(o));

// ---------------------------------------------------------------- to writers and photographers
export const offerMail = (f: any, who: any, o: any) => send(`offer:${f.id}`, who.email, `${usd(f.fee_cents)} to ${f.role === "writer" ? "write about" : "photograph"} this: ${o.title}`, [
  { h: f.role === "writer" ? "Want to go write about this?" : "Want to go shoot this?" },
  { p: `Hi, ${who.name.split(/\s+/)[0]}. It’s a sponsored ${f.role === "writer" ? "story, 500 to 700 words, in your own voice. The sponsor gets to fix facts and nothing else" : "shoot: the place, the people, the thing itself"}. It pays ${usd(f.fee_cents)}.` },
  { facts: [["What", o.details.what], ["Where", o.details.where], ["First choice", o.details.d1_said], ["Second choice", o.details.d2_said], ["Ask for", o.details.ask], ["Notes", o.details.notes]] },
  { btn: "Say yes or no", url: `${SITE}/advertise/offer?w=${f.key}${isLA(o) ? "&city=la" : ""}` }, { small: "Questions? Reply to this and you’ll get Saul." },
], { order: o.id });
export const matched = async (o: any, who: any, role: string) => {
  await toBuyer(o, `matched:${role}:${who.id}`, `${who.name} is coming: ${o.visit}`, [
    { h: `Meet your ${role}.` }, { p: `Hi, ${first(o)}. ${who.name} is coming ${o.visit} and will ask for ${o.details.ask}. You can reach them at [${who.email}](mailto:${who.email}).` },
    { p: role === "writer" ? "Do what you normally do. About a week later, you’ll get a draft so you can fix any facts." : "They’ll take the photos. You can use them afterward." },
  ]);
  await send(`${o.id}:on:${role}:${who.id}`, who.email, `You’re on: ${o.title}, ${o.visit}`, [
    { h: "You’re on." }, { facts: [["When", o.visit], ["What", o.details.what], ["Where", o.details.where], ["Ask for", o.details.ask], ["Notes", o.details.notes], ["Contact", `${o.buyer_name}, ${o.buyer_email}`]] },
    { p: role === "writer" ? "File 500 to 700 words to Saul within five days of the visit. Reply to this with your story." : "Send your ten best to Saul within three days. Reply to this with a link." },
  ], { order: o.id });
};

// ---------------------------------------------------------------- Talk to Saul
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
export async function talkMail(t: any) {
  const c = await settings(), call = t.how === "call";
  if (!call) return await tellSaul(`talk:${t.id}`, `${t.name} wrote to you`, [{ quote: t.idea }, { small: `Reply to this and it goes to ${t.name}, at ${t.email}.` }], { replyTo: t.email });
  const at = new Date(t.starts_at), end = new Date(+at + 15 * 6e4), fold = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//The Bold Italic//Store//EN", "METHOD:REQUEST", "BEGIN:VEVENT", `UID:${t.id}@thebolditalic.com`, `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(at)}`, `DTEND:${stamp(end)}`, `SUMMARY:${fold(`Call: ${t.name} and The Bold Italic`)}`, `DESCRIPTION:${fold(`Saul calls ${t.name} at ${t.phone}.\n\n${t.idea.slice(0, 300)}`)}`,
    `ORGANIZER;CN=Saul Sugarman:mailto:${c.alert_email}`, `ATTENDEE;CN=${t.name.replace(/[;:,"]/g, " ")};RSVP=TRUE:mailto:${t.email}`, `ATTENDEE;CN=Saul Sugarman;PARTSTAT=ACCEPTED:mailto:${c.alert_email}`,
    "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", "DESCRIPTION:Call", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  await tellSaul(`talk:${t.id}`, `You have a call: ${t.name}, ${whenSaid(t.starts_at)}`, [{ p: `Call ${t.name} at ${t.phone}. It’s 15 minutes.` }, { quote: t.idea }], { replyTo: t.email, ics });
  await send(`talk:${t.id}:them`, t.email, `Your call with Saul: ${whenSaid(t.starts_at)}`, [
    { h: "It’s a date." }, { p: `Hi, ${t.name.split(/\s+/)[0]}. Saul will call you at ${t.phone} at ${whenSaid(t.starts_at).split(", ").pop()} on ${long(today(at))}. Plan on 15 minutes.` },
    { small: "Can’t make it? Reply to this." },
  ], { ics });
}
