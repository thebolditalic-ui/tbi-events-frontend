// What happens after the money: approvals, the calendar, map pins, Ghost drafts, reminders, results.
// deno-lint-ignore-file no-explicit-any
import { addDays, clockCal, daysTo, db, env, hourNow, insert, long, one, order, patch, q, rows, rpc, Say, SB, settings, short, SITE, slugify, span, SVC, today, usd } from "./lib.ts";
import { adBox, adNudge, approvedMail, askChange, first, flush, gotIt, lapsed, lastDay, matched, moved, numbers, offerMail, ranMail, resultsBlocks, resultsMail, runs, tellSaul, toldSaul, turnedDown, WHAT } from "./mail.ts";
import { closeSession, connect, payReady, refund, settle, voidInvoice } from "./pay.ts";

// ---------------------------------------------------------------- the calendar
export const eventUrl = (o: any) => o.event_slug ? `${SITE}/${o.event_slug}/` : "";
const cityOf = (a: string) => /oakland/i.test(a) ? "oakland" : !a || /san francisco|\bs\.?f\.?\b/i.test(a) || !/,/.test(a) ? "sf" : "other";

const eventRow = (o: any) => {
  const d = o.details;
  return {
    title: o.title, date: d.starts, event_date: `${d.starts}T${d.time || "00:00"}:00Z`, end_date: d.ends ? `${d.ends}T00:00:00Z` : null,
    time: d.time ? clockCal(d.time) : null, time_notes: d.ends ? span(d.starts, d.ends) : null,
    venue: d.venue, address: d.address || null, city: cityOf(d.address || ""), category: d.category, categories: [d.category], price: d.price || null,
    image_url: o.photos[0]?.url || null, description: d.blurb, ticket_url: o.link_slug ? `https://tbi.fyi/${o.link_slug}` : d.link || null,
    source_name: "Manual", sponsored: o.product !== "listing",
  };
};
// The sponsored row at the top of the calendar: from the day the email goes out until the event is over, for a month at most.
const pinDates = (o: any) => {
  const from = daysTo(o.run_on) > 0 ? o.run_on : today(), month = addDays(from, 30), over = lastDay(o);
  return { pin_from: from, pin_until: over && over < month ? over : month };
};
async function pinEvent(o: any, slug: string) {
  const d = o.details;
  await db(`store_pins?order_id=eq.${o.id}`, "DELETE");
  await insert("store_pins", { order_id: o.id, title: o.title, meta: [span(d.starts, d.ends), d.time && !d.ends ? clockCal(d.time) : "", d.venue].filter(Boolean).join(" \u00b7 "), price: d.price || null, category: d.category, image_url: o.photos[0]?.url || null, url: `/${slug}/`, ...pinDates(o) });
}
async function toCalendar(o: any) {
  const d = o.details;
  if (o.event_slug) { await patch("events", `slug=eq.${o.event_slug}`, eventRow(o)); return o.event_slug; }   // approved again after a fix
  const base = `${slugify(o.title)}-${d.starts}`;
  let slug = base;
  for (let n = 2; await one(`events?select=id&slug=eq.${slug}`); n++) slug = `${base}-${n}`;
  const e = await insert("events", { slug, ...eventRow(o) });
  // If the same show was already on the calendar from somewhere else, the old copy steps aside.
  const like = "*" + o.title.replace(/[^\p{L}\p{N}]+/gu, "*").replace(/^\*|\*$/g, "") + "*";
  const twins = await rows(`events?select=id&hidden_reason=is.null&id=neq.${e.id}&title=ilike.${q(like)}&event_date=gte.${d.starts}T00:00:00Z&event_date=lte.${lastDay(o)}T23:59:59Z&limit=60`);
  for (const t of twins) await patch("events", `id=eq.${t.id}`, { hidden_reason: "duplicate", duplicate_of: e.id });
  return slug;
}
async function offCalendar(slug: string) {
  const e = await one(`events?select=id&slug=eq.${slug}`);
  if (!e) return;
  await patch("events", `duplicate_of=eq.${e.id}`, { hidden_reason: null, duplicate_of: null });
  await db(`events?id=eq.${e.id}`, "DELETE");
}

// ---------------------------------------------------------------- tbi.fyi links, so clicks can be counted
const TAKEN = new Set(["donate", "api", "admin", "about", "subscribe", "events", "www", "ads", "advertise", "store"]);
async function shortLink(o: any) {
  if (o.link_slug) { await patch("short_links", `slug=eq.${o.link_slug}`, { destination_url: o.details.link, is_active: true }); return o.link_slug; }
  const base = slugify(o.title, 34);
  for (let n = 1; n < 40; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (TAKEN.has(slug) || await one(`short_links?select=id&slug=eq.${slug}`)) continue;
    await insert("short_links", { slug, destination_url: o.details.link, notes: `Ad store ${o.code}: ${o.title}`.slice(0, 200), is_active: true });
    return slug;
  }
  return null;
}

// ---------------------------------------------------------------- finding an address on the map
export async function locate(address: string): Promise<{ lat: number; lng: number } | null> {
  const full = /,/.test(address) ? address : `${address}, San Francisco, CA`;
  const get = async (url: string) => (await fetch(url, { headers: { "user-agent": "TheBoldItalicStore/1.0" }, signal: AbortSignal.timeout(9000) })).json();
  const ok = (lat: any, lng: any) => (lat = Number(lat), lng = Number(lng), lat > 36.8 && lat < 38.9 && lng > -123.7 && lng < -121.2) ? { lat, lng } : null;
  try { const c = (await get(`${env("GEO_API_BASE") || "https://geocoding.geo.census.gov"}/geocoder/locations/onelineaddress?benchmark=Public_AR_Current&format=json&address=${q(full)}`)).result?.addressMatches?.[0]?.coordinates; if (c && ok(c.y, c.x)) return ok(c.y, c.x); } catch { /* try the next one */ }
  try { const c = (await get(`${env("OSM_API_BASE") || "https://nominatim.openstreetmap.org"}/search?format=json&limit=1&countrycodes=us&q=${q(full)}`))[0]; if (c) return ok(c.lat, c.lon); } catch { /* not found */ }
  return null;
}

// ---------------------------------------------------------------- the classified that comes with a photo story or a feature
export const includedAd = (o: any) => one(`store_orders?parent_id=eq.${o.id}&status=not.in.(declined,refunded,expired)`);
async function dropAd(o: any) {                                          // the bigger order was refunded, so this comes out too
  const a = await one(`store_orders?parent_id=eq.${o.id}&status=in.(review,changes,approved)`);
  if (!a) return;
  await pull(a);
  await patch("store_orders", `id=eq.${a.id}`, { status: "declined", event_slug: null, link_slug: null });
  if (a.status === "approved") await syncDraft(a.slot_id);
}

// ---------------------------------------------------------------- Saul's three answers
export async function approve(o: any) {
  if (!["review", "changes"].includes(o.status)) throw new Say(`This one is already ${o.status}.`, 409);
  const up: any = { status: "approved", approved_at: new Date().toISOString(), note: null };
  if (o.product === "classified") o.link_slug = up.link_slug = await shortLink(o);
  if (o.kind === "event" && (o.product === "listing" || o.product === "classified")) up.event_slug = await toCalendar(o);
  if (o.product === "classified" && o.kind === "event") await pinEvent(o, up.event_slug);
  if (o.product === "classified" && o.kind === "place" && o.details.map) {
    const at = o.details.lat ? o.details : await locate(o.details.address);
    if (!at) throw new Say("We can’t find that address on the map. Ask them for the street number and city.", 422);
    await db(`store_map_pins?order_id=eq.${o.id}`, "DELETE");
    await insert("store_map_pins", { order_id: o.id, path: o.details.map_path, name: o.title, address: o.details.address, lat: at.lat, lng: at.lng, blurb: o.details.blurb, link: `https://tbi.fyi/${o.link_slug}`, ...pinDates(o) });
  }
  if (o.product === "listing") Object.assign(up, { status: "done", ran_at: up.approved_at });
  if (o.product === "photo") up.step = "write";
  if (o.product === "feature") up.step = "writer";
  const u = await patch("store_orders", `id=eq.${o.id}&status=in.(review,changes)`, up);
  if (!u) throw new Say("Somebody already answered this one.", 409);
  await approvedMail(u, eventUrl(u));
  if (u.product === "classified") await syncDraft(u.slot_id);
  return u;
}
export async function ask(o: any, note: string) {
  if (!["review", "changes", "approved"].includes(o.status)) throw new Say(`This one is already ${o.status}.`, 409);
  if (!note) throw new Say("Write them a note first.", 400, "note");
  const n = Number(o.details.asked || 0) + 1;
  const u = await patch("store_orders", `id=eq.${o.id}`, { status: "changes", note, details: { ...o.details, asked: n } });
  await askChange(u, note, n);
  if (o.status === "approved" && o.product === "classified") await syncDraft(o.slot_id);      // the old words come out of the draft
  return u;
}
// Takes down everything an order put up.
export async function pull(o: any) {
  if (o.event_slug) await offCalendar(o.event_slug);
  if (o.link_slug) await patch("short_links", `slug=eq.${o.link_slug}`, { is_active: false });
  if (o.banner_id) await patch("banners", `id=eq.${o.banner_id}`, { is_active: false });
  await db(`store_pins?order_id=eq.${o.id}`, "DELETE");
  await db(`store_map_pins?order_id=eq.${o.id}`, "DELETE");
  await patch("store_offers", `order_id=eq.${o.id}&status=eq.sent`, { status: "withdrawn" });
}
export async function undo(o: any) {
  await pull(o);
  const u = await patch("store_orders", `id=eq.${o.id}`, { status: "refunded", refunded_at: new Date().toISOString(), event_slug: null, link_slug: null, banner_id: null });
  await dropAd(o);
  if (o.product === "classified" && o.status === "approved") await syncDraft(o.slot_id);
  return u;
}
export async function turnDown(o: any, note: string) {
  if (["refunded", "declined", "expired", "pending"].includes(o.status)) throw new Say(`This one is already ${o.status}.`, 409);
  if (["ran", "done"].includes(o.status) && o.product !== "listing") throw new Say("This one already ran. Refund it in Stripe if you need to.", 409);
  let u;
  if (o.paid_at && o.amount_cents) { await refund(o); u = await undo(o); }
  else {
    if (o.stripe_invoice) await voidInvoice(o.stripe_invoice).catch(() => null);
    await pull(o);
    u = await patch("store_orders", `id=eq.${o.id}`, { status: "declined", event_slug: null, link_slug: null, hold_until: null });
  }
  await turnedDown(u, note);
  return u;
}
export async function move(o: any, slot: number) {
  const was = o.slot_id, [u] = await rpc("store_move", { p_order: o.id, p_slot: slot }).catch((e) => { throw new Say(/slot_full/.test(String(e)) ? "That date is full." : "That date isn’t open.", 409); });
  if (!u) throw new Say("This one can’t move now.", 409);
  if (u.product === "classified") for (const t of ["store_pins", "store_map_pins"]) await patch(t, `order_id=eq.${u.id}`, pinDates(u));
  await moved(u);
  if (u.product === "classified" && u.status === "approved") { await syncDraft(was); await syncDraft(u.slot_id); }
  return u;
}

// ---------------------------------------------------------------- writers and photographers
export async function offer(o: any, person: any, fee: number, key: string) {
  if (o.product !== "feature" || o.status !== "approved") throw new Say("Approve the feature first.", 409);
  await patch("store_offers", `order_id=eq.${o.id}&role=eq.${person.role}&status=eq.sent`, { status: "withdrawn" });
  const f = await insert("store_offers", { order_id: o.id, person_id: person.id, role: person.role, fee_cents: fee, key });
  if (person.role === "writer" && !o.visit) await patch("store_orders", `id=eq.${o.id}`, { step: "offered" });
  await offerMail(f, person, o);
  return f;
}
export async function answer(f: any, yes: boolean, choice: number) {
  if (f.status !== "sent") throw new Say(f.status === "withdrawn" ? "This one went to somebody else. Thanks anyway." : "You already answered this one.", 409);
  const o = await order(f.order_id), who = await one(`store_people?id=eq.${f.person_id}`);
  if (!o || o.status !== "approved") throw new Say("This job was called off.", 409);
  const u = await patch("store_offers", `id=eq.${f.id}&status=eq.sent`, { status: yes ? "yes" : "no", choice: yes ? choice : null, answered_at: new Date().toISOString() });
  if (!u) throw new Say("You already answered this one.", 409);
  if (!yes) {
    if (f.role === "writer") await patch("store_orders", `id=eq.${o.id}`, { step: "writer" });
    await tellSaul(`offer:${f.id}:no`, `${who.name} can’t do ${o.title}`, [{ p: `It still needs a ${f.role}. They wanted ${o.details.d1_said} or ${o.details.d2_said}.` }, { btn: "Pick somebody else", url: `${env("STORE_ADMIN") || "https://admin.thebolditalic.com"}/orders` }], { order: o.id, replyTo: who.email });
    return o;
  }
  const visit = o.visit && f.role === "photographer" ? o.visit : choice === 2 ? o.details.d2_said : o.details.d1_said;
  const v = await patch("store_orders", `id=eq.${o.id}`, { visit, ...(f.role === "writer" ? { step: "visit" } : {}) });
  await matched(v, who, f.role);
  await tellSaul(`offer:${f.id}:yes`, `${who.name} said yes: ${o.title}`, [{ p: `They’re going ${visit}. ${first(o)} has been told. You owe ${who.name.split(/\s+/)[0]} ${usd(f.fee_cents)} when it’s filed.` }], { order: o.id, replyTo: who.email });
  return v;
}

// ---------------------------------------------------------------- Ghost
const GHOST = env("GHOST_API_BASE") || "https://the-bold-italic.ghost.io";
async function ghostToken() {
  const [id, secret] = env("GHOST_ADMIN_KEY").split(":"), u = (s: string) => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const iat = Math.floor(Date.now() / 1000), head = u(JSON.stringify({ alg: "HS256", typ: "JWT", kid: id })) + "." + u(JSON.stringify({ iat, exp: iat + 300, aud: "/admin/" }));
  const k = await crypto.subtle.importKey("raw", Uint8Array.from(secret.match(/../g)!, (h) => parseInt(h, 16)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return head + "." + u(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(head)))));
}
export async function ghost(method: string, path: string, body?: unknown) {
  if (!env("GHOST_ADMIN_KEY")) throw new Error("Ghost isn’t connected");
  const r = await fetch(`${GHOST}/ghost/api/admin/${path}`, { method, signal: AbortSignal.timeout(20000), headers: { authorization: `Ghost ${await ghostToken()}`, "content-type": "application/json", "accept-version": "v5.0" }, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(`Ghost: ${d.errors?.[0]?.context || d.errors?.[0]?.message || r.status}`), { status: r.status });
  return d;
}
export const editor = (id: string) => `${GHOST}/ghost/#/editor/post/${id}`;
const blank = { children: [], direction: null, format: "", indent: 0, type: "paragraph", version: 1 };
const lexical = (ads: any[]) => JSON.stringify({ root: { children: [blank, ...ads.map((o) => ({ type: "html", version: 1, html: adBox(o) })), blank], direction: null, format: "", indent: 0, type: "root", version: 1 } });
const adsIn = (slot: number) => rows(`store_orders?slot_id=eq.${slot}&product=eq.classified&status=eq.approved&order=paid_at.asc`);

// Starts the email in Ghost with its paid ads already in place. Always a draft: it can't send anything.
export async function prep(slot: number) {
  const s = await one(`store_slots?id=eq.${slot}`), ads = await adsIn(slot);
  if (!s || s.kind !== "email") throw new Say("That isn’t an email date.");
  if (!ads.length) throw new Say("There are no approved ads for that email yet.", 409);
  if (s.ghost_post_id) { await syncDraft(slot); return { url: editor(s.ghost_post_id), ads: ads.length }; }
  const p = (await ghost("POST", "posts/", { posts: [{ title: `Email for ${long(s.run_on)}`, status: "draft", lexical: lexical(ads) }] })).posts[0];
  await patch("store_slots", `id=eq.${slot}`, { ghost_post_id: p.id, ghost_updated_at: p.updated_at, prepped_at: new Date().toISOString() });
  return { url: editor(p.id), ads: ads.length };
}
// Keeps that draft in step with late approvals and refunds, but only until Saul starts writing in it. After that it tells him instead.
export async function syncDraft(slot: number | null) {
  const s = slot ? await one(`store_slots?id=eq.${slot}`) : null;
  if (!s?.ghost_post_id || s.ran_at) return;
  let p;
  try { p = (await ghost("GET", `posts/${s.ghost_post_id}/?formats=lexical`)).posts[0]; }
  catch (e) { if ((e as any).status === 404) await patch("store_slots", `id=eq.${s.id}`, { ghost_post_id: null, ghost_updated_at: null, prepped_at: null }); return; }
  if (p.status !== "draft") return;
  const ads = await adsIn(s.id), has = [...String(p.lexical).matchAll(/tbi-ad:(TBI-\w+)/g)].map((m) => m[1]);
  const add = ads.filter((o) => !has.includes(o.code)), drop = has.filter((c) => !ads.some((o) => o.code === c));
  if (!add.length && !drop.length) return;
  if (p.updated_at === s.ghost_updated_at) {
    const n = (await ghost("PUT", `posts/${p.id}/`, { posts: [{ lexical: lexical(ads), updated_at: p.updated_at }] })).posts[0];
    await patch("store_slots", `id=eq.${s.id}`, { ghost_updated_at: n.updated_at });
    return;
  }
  const gone = drop.length ? await rows(`store_orders?select=title,code&code=in.(${drop.join(",")})`) : [];
  await tellSaul(`slot:${s.id}:sync:${[...add.map((o) => "+" + o.code), ...drop.map((c) => "-" + c)].join()}`, `${long(s.run_on)}: the ads changed`, [
    ...(add.length ? [{ p: `Add ${add.map((o) => o.title).join(" and ")}. Copy it from the Orders tab and paste it into your draft.` }] : []),
    ...(gone.length ? [{ p: `Take out ${gone.map((o: any) => o.title).join(" and ")}. It was refunded or moved.` }] : []),
    { btn: "Open Orders", url: "https://admin.thebolditalic.com/orders" },
  ]);
}

// ---------------------------------------------------------------- it ran
export async function ran(o: any, url: string, more: any = {}) {
  if (o.status !== "approved") throw new Say(`This one is already ${o.status}.`, 409);
  const { pin, ...rest } = more;
  const u = await patch("store_orders", `id=eq.${o.id}&status=eq.approved`, { status: "ran", step: null, ran_at: new Date().toISOString(), run_url: url || null, ...rest });
  if (u && pin) await insert("store_pins", { order_id: u.id, ...pin, url, pin_from: today(), pin_until: addDays(today(), 14) });   // features: the story itself, for two weeks
  if (u) await ranMail(u, eventUrl(u));
  return u;
}
// For when Saul sends it somewhere the store can't see, like Substack.
export async function sent(slot: number, url: string) {
  const s = await one(`store_slots?id=eq.${slot}&kind=eq.email`), ads = s ? await adsIn(slot) : [];
  if (!s) throw new Say("That isn’t an email date.");
  await patch("store_slots", `id=eq.${slot}`, { ran_at: new Date().toISOString(), run_url: url || null });
  for (const o of ads) await ran(o, url);
  return { ads: ads.length };
}
async function findSent(s: any) {
  const ads = await adsIn(s.id);
  if (!ads.length) return;
  const d = await ghost("GET", `posts/?limit=25&order=${q("published_at desc")}&include=email&formats=lexical&filter=${q(`status:[published,sent]+published_at:>='${addDays(s.run_on, -2)} 00:00:00'`)}`);
  const missed = [...ads];
  for (const p of d.posts || []) {
    if (!p.email || p.email.status === "failed") continue;
    for (const o of ads) {
      const i = missed.indexOf(o);
      if (i < 0 || !(String(p.lexical).includes(`tbi-ad:${o.code}`) || String(p.lexical).includes(`tbi.fyi/${o.link_slug}`))) continue;
      missed.splice(i, 1);
      await ran(o, p.status === "published" ? p.url : "");
      if (!s.ran_at) { s.ran_at = p.published_at; await patch("store_slots", `id=eq.${s.id}`, { ran_at: p.published_at, run_url: p.url }); }
    }
  }
  const there = "https://admin.thebolditalic.com/orders";
  if (s.ran_at && missed.length) await tellSaul(`slot:${s.id}:missed`, `${missed.length === 1 ? "An ad" : `${missed.length} ads`} didn’t make it into ${long(s.run_on)}`, [{ p: `${missed.map((o) => `${o.title} (${o.buyer_name})`).join(", ")} paid for that email and ${missed.length === 1 ? "isn’t" : "aren’t"} in it. Move ${missed.length === 1 ? "it" : "them"} to the next one or refund.` }, { btn: "Open Orders", url: there }]);
  const late = -daysTo(s.run_on);
  if (!s.ran_at && late >= 0 && late <= 4 && hourNow() >= (late ? 10 : 18) && s.late_told_on !== today()) {
    await patch("store_slots", `id=eq.${s.id}`, { late_told_on: today() });
    await tellSaul(`slot:${s.id}:late:${today()}`, `${late ? "Still waiting" : "Today’s email hasn’t gone out"}: ${ads.length} paid ${ads.length === 1 ? "ad" : "ads"}`, [
      { p: `${ads.map((o) => `${o.title} (${o.buyer_name})`).join(", ")} paid to be in the email on ${long(s.run_on)}, and the store can’t find it in Ghost. Send it, or move ${ads.length === 1 ? "the ad" : "the ads"} to another date.` },
      ...(s.ghost_post_id ? [{ btn: "Open the draft", url: editor(s.ghost_post_id) }] : []), { btn: "Open Orders", url: there, line: true }]);
  }
}

// ---------------------------------------------------------------- results
const pinSaid = async (o: any) => {
  const e = await one(`store_pins?select=pin_until&order_id=eq.${o.id}`);
  return e?.pin_until && daysTo(e.pin_until) > 0 ? short(e.pin_until) : "";
};
export async function results(o: any, now = false) {
  const r = await rpc("store_numbers", { p_order: o.id }), u = { ...(await patch("store_orders", `id=eq.${o.id}`, { results: r })), pin_until_said: await pinSaid(o) };
  if (!now && !o.results_told_at) {                                      // Saul sees the numbers a day before the buyer does
    const none = !numbers(u).length;                                     // nothing counted: the buyer hears nothing until Saul decides
    await tellSaul(`${o.id}:results:preview`, none ? `No numbers came in for ${o.title}` : `${first(o)}’s numbers go out tomorrow`, [
      { p: none ? `The store didn’t count a single click or view, so ${o.buyer_name} won’t get an email about it. You can still send one from the Orders tab.` : `This is what ${o.buyer_name} gets for ${o.title}. To hold it, open the order in the Orders tab.` },
      ...numbers(u), { p: " " }, { btn: "Open Orders", url: "https://admin.thebolditalic.com/orders", line: true }], { order: o.id });
    return await patch("store_orders", `id=eq.${o.id}`, { results_told_at: new Date().toISOString(), ...(none ? { results_hold: true } : {}) });
  }
  await resultsMail(u);
  return await patch("store_orders", `id=eq.${o.id}`, { status: "done", results_sent_at: new Date().toISOString(), results_hold: false });
}
export { resultsBlocks };

// ---------------------------------------------------------------- every ten minutes
export async function tick() {
  const did: Record<string, unknown> = {}, now = new Date().toISOString();
  const step = async (name: string, fn: () => Promise<unknown>) => { try { const r = await fn(); if (r) did[name] = r; } catch (e) { did[name] = `error: ${(e as Error).message}`; console.error(name, e); } };
  const each = async (path: string, fn: (o: any) => Promise<unknown>) => { let n = 0; for (const o of await rows(path)) { try { await fn(o); n++; } catch (e) { console.error(path, o.id, e); } } return n; };

  await step("connected_stripe", connect);
  await step("dates", async () => { await rpc("store_fill_slots"); });
  // Paid but we never heard? Ask Stripe. Out of time? Let the spot go.
  await step("holds", () => each(`store_orders?status=eq.pending&hold_until=lt.${q(now)}&limit=40`, async (o) => {
    if (payReady() && (await settle(o)).paid_at) return;
    if (o.stripe_session) await closeSession(o.stripe_session);
    await patch("store_orders", `id=eq.${o.id}&status=eq.pending`, { status: "expired", hold_until: null });
  }));
  await step("invoices", () => each(`store_orders?status=eq.invoiced&limit=40`, async (o) => {
    if (payReady() && (await settle(o)).paid_at) return;
    if (o.hold_until > now) return;
    if (o.stripe_invoice) await voidInvoice(o.stripe_invoice);
    const u = await patch("store_orders", `id=eq.${o.id}&status=eq.invoiced`, { status: "expired", hold_until: null });
    if (u) await lapsed(o);
  }));
  // Three days out, the email's draft is started and Saul hears about it.
  await step("drafts", () => each(`store_slots?kind=eq.email&ran_at=is.null&prepped_at=is.null&run_on=gte.${today()}&run_on=lte.${addDays(today(), 3)}`, async (s) => {
    const ads = await adsIn(s.id);
    if (!ads.length) return;
    const d = await prep(s.id);
    await tellSaul(`slot:${s.id}:prep`, `${long(s.run_on)}: your email has ${ads.length} paid ${ads.length === 1 ? "ad" : "ads"} in it`, [
      { p: `The draft is started in Ghost with the ${ads.length === 1 ? "ad" : "ads"} already in place. Write around ${ads.length === 1 ? "it" : "them"} and send it ${long(s.run_on)}.` },
      { facts: ads.map((o, i) => [`Ad ${i + 1}`, `${o.title}, for ${o.buyer_name}`] as [string, string]) }, { btn: "Open the draft", url: d.url },
      { small: "Sending on Substack too? The Orders tab has a copy button for each ad." }]);
  }));
  await step("sent", () => each(`store_slots?kind=eq.email&ran_at=is.null&run_on=gte.${addDays(today(), -10)}&run_on=lte.${addDays(today(), 1)}`, findSent));
  await step("photo_weeks", () => each(`store_orders?product=eq.photo&status=eq.approved&step=eq.write&run_on=gte.${today()}&run_on=lte.${addDays(today(), 5)}&limit=5`, (o) =>
    tellSaul(`${o.id}:photo:${o.run_on}`, `Next up on social media: ${o.title}`, [{ p: `${o.buyer_name} paid ${usd(o.amount_cents)} for a photo story ${runs(o)}. Here’s what they sent.` }, { facts: [["Address", o.details.address], ["Opened", o.details.opened], ["Tag", o.details.page], ["The good parts", o.details.story]] }, { pics: o.photos }, { p: "When you post it, turn on Customize post, open the … menu under the text and pick Tag brand. That puts the paid partnership label on it. It goes on X, Instagram and Threads too. Say it’s sponsored right in the words there." }, { btn: "Open Orders", url: "https://admin.thebolditalic.com/orders" }], { order: o.id, replyTo: o.buyer_email })));
  // Two days after paying, then a week after: the buyer still has a classified to write.
  await step("nudges", () => each(`store_orders?product=in.(photo,feature)&status=in.(review,changes,approved,ran)&paid_at=lt.${q(new Date(Date.now() - 2 * 864e5).toISOString())}&paid_at=gt.${q(new Date(Date.now() - 30 * 864e5).toISOString())}&limit=40`, async (o) => {
    if (!await includedAd(o)) await adNudge(o, Date.now() - +new Date(o.paid_at) > 7 * 864e5 ? 2 : 1);
  }));
  const week = q(new Date(Date.now() - 7 * 864e5).toISOString()), day = q(new Date(Date.now() - 20 * 36e5).toISOString());
  await step("results", () => each(`store_orders?status=eq.ran&results_hold=is.false&ran_at=lt.${week}&or=(results_told_at.is.null,results_told_at.lt.${day})&limit=20`, (o) => results(o)));
  await step("followers", async () => {
    const c = await settings();
    if (c.fb_checked_on && daysTo(c.fb_checked_on) > -7) return;
    // Each network reports its own count. If one doesn't answer, last week's number stands. X charges for this, so X is typed in by hand.
    const k = (await one("social_secrets?select=fb_page_access_token,ig_access_token,threads_access_token&id=eq.1")) || {}, up: Record<string, unknown> = { fb_checked_on: today() };
    const ask = async (col: string, token: string, url: string, read: (d: any) => unknown) => {
      if (!token) return;
      try { const n = Number(read(await (await fetch(`${url}&access_token=${token}`, { signal: AbortSignal.timeout(9000) })).json())); if (n > 500) up[col] = n; else console.error("followers", col, "no number"); } catch (e) { console.error("followers", col, (e as Error).name); }
    };
    await ask("fb_followers", k.fb_page_access_token, "https://graph.facebook.com/v21.0/153350119897?fields=followers_count", (d) => d.followers_count);
    await ask("ig_followers", k.ig_access_token, "https://graph.instagram.com/v21.0/me?fields=followers_count", (d) => d.followers_count);
    await ask("threads_followers", k.threads_access_token, "https://graph.threads.net/v1.0/me/threads_insights?metric=followers_count", (d) => d.data?.[0]?.total_value?.value);
    await patch("store_settings", "id=eq.1", up);
    return up;
  });
  await step("tidy", async () => { await db(`store_hits?at=lt.${q(new Date(Date.now() - 2 * 864e5).toISOString())}`, "DELETE", undefined, "return=minimal"); });
  await step("mail", flush);
  return did;
}

// Copies a picture into the store's own bucket, so the Orders tab can draw a banner with it.
export async function borrow(url: string) {
  const r = await fetch(url), type = r.headers.get("content-type") || "";
  if (!r.ok || !/^image\/(jpeg|png|webp)/.test(type)) throw new Say("We couldn’t get that story’s picture.");
  const path = `b/${crypto.randomUUID()}.${type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg"}`;
  const up = await fetch(`${SB}/storage/v1/object/store/${path}`, { method: "POST", headers: { apikey: SVC, Authorization: `Bearer ${SVC}`, "content-type": type }, body: await r.arrayBuffer() });
  if (!up.ok) throw new Error(`upload ${up.status}`);
  return `${SB}/storage/v1/object/public/store/${path}`;
}
export { gotIt, toldSaul, WHAT };
