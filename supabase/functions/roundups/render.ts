// The event roundups, San Francisco and Los Angeles: how a row in the table roundups becomes a story.
// The story is kept as parts (intro, lead pick, free lists, days, runs), never as a page of HTML, so one event can be changed
// without touching the rest. Headings, links, the free-list counts, the closing lines and the footer are all made here.
// deno-lint-ignore-file no-explicit-any

export type City = "sf" | "la"; export type Part = "weekday" | "weekend";
export const CITY = {
  sf: { name: "San Francisco", events: "https://events.thebolditalic.com/", listing: "https://events.thebolditalic.com/", standing: "https://www.thebolditalic.com/what-to-do-in-san-francisco-this-week/" },
  la: { name: "Los Angeles", events: "https://events.thebolditalic.com/la", listing: "https://events.thebolditalic.com/la/", standing: "https://www.thebolditalic.com/what-to-do-in-los-angeles-this-week/" },
};
const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const d = (iso: string) => { const [y, m, n] = iso.split("-").map(Number); return { y, m: MONTH[m - 1], n }; };
/** "January 8 to 10, 2027", "April 30 to May 2, 2027". The year is the one the story ends in. The site reads the last day from this. */
export function datesOf(starts: string, ends: string): string { const a = d(starts), b = d(ends); return `${a.m} ${a.n} to ${a.m === b.m ? "" : b.m + " "}${b.n}, ${b.y}`; }
export const titleOf = (r: any): string => r.title || `What to do in ${CITY[r.city as City].name} ${r.part === "weekend" ? "this weekend" : "this week"}: ${datesOf(r.starts, r.ends)}`;
export const slugOf = (r: any): string => r.slug || titleOf(r).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const NUM = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
/** A bare & becomes &amp;. Everything else is kept as written: the parts may hold simple marks such as <em>. */
export const safe = (s: unknown) => String(s ?? "").replace(/&(?!(?:[a-z]+|#\d+|#x[0-9a-f]+);)/gi, "&amp;").trim();
const attr = (s: unknown) => safe(s).replace(/"/g, "&quot;").replace(/</g, "&lt;");
export const plain = (s: unknown) => String(s ?? "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
export const paras = (t: unknown): string[] => (Array.isArray(t) ? t : [t]).map((x) => safe(x)).filter(Boolean);
const link = (city: City, q: any) => `<a href="${CITY[city].listing}${q.slug}/">${safe(q.name)}</a>`;
/** The details line: "Saturday, Jan. 9 · 2 p.m. · Place, address · $15". The first piece, the day, is bold. The site needs the dots. */
const meta = (q: any) => { const [day, ...rest] = safe(q.meta).split(" · "); return `<p><strong>${day}</strong>${rest.length ? " · " + rest.join(" · ") : ""}</p>`; };
const figure = (p: any) => p?.url ? `<figure class="kg-card kg-image-card kg-card-hascaption"><img src="${attr(p.url)}" class="kg-image" alt="${attr(p.alt)}" loading="lazy"${p.w ? ` width="${p.w}"` : ""}${p.h ? ` height="${p.h}"` : ""}><figcaption>${safe(p.caption)}</figcaption></figure>` : "";
const body = (q: any) => meta(q) + figure(q.photo) + paras(q.text).map((t) => `<p>${t}</p>`).join("");
const item = (city: City, q: any) => `<li>${link(city, q)}: ${safe(paras(q.text).join(" "))}</li>`;

/** Every pick in a story, in order, with where it sits. */
export function picks(c: any): { where: string; q: any }[] {
  return [...(c.lead ? [{ where: "lead", q: c.lead }] : []), ...(c.free ?? []).map((q: any) => ({ where: "free", q })), ...(c.museums ?? []).map((q: any) => ({ where: "museums", q })),
    ...(c.days ?? []).flatMap((s: any) => (s.picks ?? []).map((q: any) => ({ where: s.heading, q }))), ...(c.runs ?? []).flatMap((s: any) => (s.picks ?? []).map((q: any) => ({ where: s.heading, q })))];
}
/** The story without the picks whose listing is canceled, sold out or gone. */
export function without(c: any, gone: Set<string>): any {
  const ok = (q: any) => !gone.has(q.slug), keep = (l: any[]) => (l ?? []).filter(ok), secs = (l: any[]) => (l ?? []).map((s: any) => ({ ...s, picks: keep(s.picks) })).filter((s: any) => s.picks.length);
  return { ...c, free: keep(c.free), museums: keep(c.museums), days: secs(c.days), runs: secs(c.runs) };
}
export function toHtml(r: any, c = r.content): string {
  const city = r.city as City, we = r.part === "weekend", when = we ? "this weekend" : "this week", C = CITY[city], out: string[] = [];
  out.push(...paras(c.intro).map((t) => `<p>${t}</p>`));
  if (c.lead) out.push(`<h2>If you only do one thing: ${link(city, c.lead)}</h2>`, body(c.lead));
  const free = c.free ?? [], mus = c.museums ?? [];
  if (free.length) out.push(`<h2>Free ${when}</h2><p>${safe(c.free_line) || `${NUM[free.length] ?? free.length} more that cost${free.length === 1 ? "s" : ""} nothing to walk into.`}</p><ul>${free.map((q: any) => item(city, q)).join("")}</ul>`);
  if (mus.length) out.push(`<h2>Free ${when} at the museums</h2>${c.museums_line ? `<p>${safe(c.museums_line)}</p>` : ""}<ul>${mus.map((q: any) => item(city, q)).join("")}</ul>`);
  for (const s of [...(c.days ?? []), ...(c.runs ?? [])]) if (s.picks?.length) out.push(`<h2>${safe(s.heading)}</h2>${s.note ? `<p>${safe(s.note)}</p>` : ""}`, ...s.picks.map((q: any) => `<h3>${link(city, q)}</h3>${body(q)}`));
  const place = city === "sf" ? "in the city" : "in L.A.", page = city === "sf" ? "our events page" : "our Los Angeles events page";
  out.push(`<h2>The rest of the calendar</h2><p>Everything else happening ${place} ${when} is on <a href="${C.events}">${page}</a>.${c.end ? " " + safe(c.end) : ""} ${we
    ? `Monday to Thursday gets <a href="${C.standing}">a list of its own</a>, up every Monday.` : `Friday to Sunday gets <a href="${C.standing}">a list of its own</a>, up every Friday.`}</p>`);
  out.push(`<hr>${city === "sf" ? "<p><em>Saul Sugarman is editor-in-chief and owner of The Bold Italic.</em></p>" : ""}<p><em>The Bold Italic is a not-for-profit media organization, and we publish first-person perspectives about ${city === "sf" ? "San Francisco and the Bay Area" : "Los Angeles, San Francisco, and the Bay Area"}. We operate under a fiscal sponsorship of a 501(c)(3).</em></p>`
    + `<p><em>You can </em><a href="https://www.thebolditalic.com/#/portal/signup"><strong><em>become a paid subscriber</em></strong></a><em>. Or </em><a href="https://tbi.fyi/donate"><strong><em>donate</em></strong></a><em>. Or </em><a href="https://www.thebolditalic.com/about/${city === "la" ? "#la" : ""}"><strong><em>learn more about us</em></strong></a><em>.</em></p>`);
  return out.join("");
}
const TAG: Record<string, any> = { Holidays: { name: "Holidays", slug: "holidays" }, "LGBTQ+": { name: "LGBTQ+", slug: "lgbtq" } };
/** Ghost tags. San Francisco: Homepage Story gives the day at the top of the homepage and is never first. #no-byline is always last (Saul, Dec. 29, 2026). */
export function tagsOf(r: any): any[] {
  const extra = ["Holidays", "LGBTQ+"].filter((t) => (r.tags ?? []).includes(t)).map((t) => TAG[t]), T = (name: string, slug: string) => ({ name, slug });
  return r.city === "sf" ? [T("Events", "events"), ...extra, T("Homepage Story", "homepage-story"), T("#featuredevent", "hash-featuredevent"), T("#no-byline", "hash-no-byline")]
    : [T("Los Angeles", "los-angeles"), T("Events", "events"), ...extra, T("#la", "hash-la"), T("#no-byline", "hash-no-byline")];
}
export const words = (html: string) => plain(html.replace(/<(?:\/p|\/h\d|\/li|br)[^>]*>/g, " ")).split(" ").filter(Boolean).length;

// ---------- what would be wrong with it ----------
const BANNED: [RegExp, string][] = [[/[\u2013\u2014]/, "a dash used as punctuation"], [/\bthis is the part\b|\bhere.s the part\b/i, "“this is the part”"], [/quiet part/i, "“the quiet part”"], [/\b(everyone|everybody) (else )?missed\b/i, "“the part everyone missed”"], [/why it matters/i, "“why it matters”"],
  [/\bsan fran\b|\bfrisco\b/i, "a nickname for San Francisco"], [/(^|[\s(])["']|["'](?=[\s.,;:!?)]|$)|\w'\w/, "straight quotes"]];
const WATCH: [RegExp, string][] = [[/\bblink/i, "blinking"], [/\bnestled\b|\bvibrant\b|\bbustling\b|\bhidden gem|\bcurated\b|\bimmersive\b|\bunforgettable\b|\btapestry\b|\bmust-see\b/i, "a brochure word"]];
const DOW = ["Sun", "Mon", "Tues", "Wednes", "Thurs", "Fri", "Satur"], MO = "(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.?";
/** "Saturday, Jan. 17" when Jan. 17 is a Sunday. Ranges such as "Friday to Sunday, Jan. 15 to 17" are read too. */
export function wrongDays(t: string, starts: string): string[] {
  const out: string[] = [], y = +starts.slice(0, 4), dec = starts.slice(5, 7) === "12";
  const is = (w: string, mon: string, n: string) => { const m = MONTH.findIndex((x) => x.startsWith(mon)), yy = m === 0 && dec ? y + 1 : y, k = new Date(Date.UTC(yy, m, +n)).getUTCDay(); if (DOW[k] !== w) out.push(`${w}day next to ${mon}. ${n}, which is a ${DOW[k]}day`); };
  const D = "(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day";
  for (const m of t.matchAll(new RegExp(`${D},? (?:to|and|through) ${D}, ${MO} (\\d{1,2}) (?:to|and|through) (?:${MO} )?(\\d{1,2})\\b`, "g"))) { is(m[1], m[3], m[4]); is(m[2], m[5] ?? m[3], m[6]); }
  for (const m of t.matchAll(new RegExp(`(?<!to |and |through )\\b${D},? (?:the )?${MO} (\\d{1,2})\\b`, "g"))) is(m[1], m[2], m[3]);
  return out;
}
const AGG = /funcheap|dothebay|do415|dola\.com|dostuff|partiful|secretsanfrancisco|secretlosangeles|meetup\.com|sfstation/i;
/** hard: it can't go out like this. soft: look at it. Every listing it links to is in rows (by slug). before: slugs used by the story before it. */
export function problems(r: any, rows: Map<string, any>, before = new Set<string>()): { hard: string[]; soft: string[] } {
  const c = r.content ?? {}, hard: string[] = [], soft: string[] = [], all = picks(c), we = r.part === "weekend";
  const intro = paras(c.intro), n = intro.join(" ").split(/\s+/).filter(Boolean).length;
  if (!intro.length) hard.push("no intro"); else { if (!/Here are The Bold Italic’s picks\.$/.test(plain(intro.at(-1)))) hard.push("the intro must end: Here are The Bold Italic’s picks."); if (n < 20 || n > 110) soft.push(`the intro is ${n} words`); }
  if (!c.lead) hard.push("no lead pick"); if (!r.excerpt) hard.push("no summary line"); else if (r.excerpt.length > 170) soft.push(`the summary line is ${r.excerpt.length} characters (160 is the aim)`);
  if (!r.photo?.url) hard.push("no lead picture"); else { if (!/^https:\/\/(storage\.ghost\.io|www\.thebolditalic\.com)\//.test(r.photo.url)) hard.push("the lead picture isn't in Ghost's storage"); if (!r.photo.alt) hard.push("the lead picture has no description"); if (!/photo|image|courtesy|illustration|poster/i.test(r.photo.caption ?? "")) soft.push("the lead picture's caption has no credit"); }
  if (all.length < 8) hard.push(`only ${all.length} picks`); else if (all.length < 11) soft.push(`${all.length} picks (12 to 18 is the aim)`); else if (all.length > 24) soft.push(`${all.length} picks`);
  const seen = new Set<string>(), shots = all.filter((x) => x.q.photo?.url);
  for (const { where, q } of all) {
    const name = plain(q.name), L = rows.get(q.slug), at = `${name} (${where})`;
    if (!q.slug || !L) { hard.push(`${at}: no listing at ${q.slug}`); continue; }
    if (seen.has(q.slug)) hard.push(`${at}: in the story twice`); seen.add(q.slug);
    if (L.hidden_reason) soft.push(`${at}: its listing is hidden (${L.hidden_reason})`); if (L.sold_out) soft.push(`${at}: its listing says sold out`);
    if (!L.image_url) soft.push(`${at}: its listing has no photo`); if (!(L.venue || L.address)) soft.push(`${at}: its listing has no venue`); if (!L.ticket_url || AGG.test(L.ticket_url)) soft.push(`${at}: its listing has no direct link`);
    const a = String(L.event_date ?? "").slice(0, 10), b = String(L.end_date ?? "").slice(0, 10) || a;
    if (a && (a > r.ends || (b >= a ? b : a) < r.starts) && !(where !== "lead" && /through|daily|closed/i.test(plain(q.meta ?? q.text)))) soft.push(`${at}: its listing is for ${a}${b !== a ? " to " + b : ""}`);
    if (where !== "free" && where !== "museums") { if (!/ · /.test(q.meta ?? "")) hard.push(`${at}: its details line has no dots`); if (!paras(q.text).length) hard.push(`${at}: no description`); } else if (!paras(q.text).length) hard.push(`${at}: no description`);
    if (before.has(q.slug)) soft.push(`${at}: also in the story before this one`);
    if (/giants/i.test(name) && r.city === "sf") hard.push(`${at}: no Giants games`);
  }
  if (!shots.length) soft.push("no photo inside the story"); for (const { q } of shots) { const k = plain(q.photo.caption).toLowerCase().replace(/[“”"]/g, ""), m = plain(q.name).toLowerCase().replace(/[“”"]/g, ""); if (!k.startsWith(m.slice(0, Math.min(14, m.length)))) soft.push(`the caption of ${plain(q.name)}'s photo should start with its name`); if (!q.photo.alt) hard.push(`${plain(q.name)}'s photo has no description`); }
  const words_ = [r.excerpt, ...intro, c.free_line, c.museums_line, c.end, r.photo?.caption, r.photo?.alt, ...[...(c.days ?? []), ...(c.runs ?? [])].flatMap((s: any) => [s.heading, s.note]), ...all.flatMap(({ q }) => [q.name, q.meta, ...paras(q.text), q.photo?.caption, q.photo?.alt])];
  for (const t of words_) { const p = plain(String(t ?? "")); for (const [re, what] of BANNED) if (re.test(p)) hard.push(`${what}: “${p.slice(0, 70)}”`); for (const [re, what] of WATCH) if (re.test(p)) soft.push(`${what}: “${p.slice(0, 70)}”`); for (const w of wrongDays(p, r.starts)) hard.push(`${w}: “${p.slice(0, 60)}”`); }
  if (!(c.free ?? []).length) soft.push("nothing free"); if (we && /this week\b(?!end)/i.test(words_.slice(0, 2).join(" "))) soft.push("a weekend story that says “this week”");
  return { hard: [...new Set(hard)], soft: [...new Set(soft)] };
}
