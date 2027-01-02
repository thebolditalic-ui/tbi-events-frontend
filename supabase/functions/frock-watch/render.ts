// Frock Flock: turns what is written down in Supabase into the pieces of thebolditalic.com/frock-flock/. No network in here.
//
// Words are kept the way Saul types them: **bold**, _italic_, [words](https://address), an empty line between paragraphs.
// Anything else is shown as it is. Links to other sites get ?ref=thebolditalic.com, the way Ghost does it in stories.
// The class names are the ones assets/tbi/tbi-fw.css in the Ghost theme already knows (kg-button-card is Ghost's own button).

export type Look = { address: string; headline: string; posted_at: string; words: string; buttons: { label: string; link: string }[]; photo: string; photo_alt: string; credit: string; credit_on_right: boolean };
export type Party = { on_date: string; name: string; link: string | null; place: string | null; words: string | null; photo: string; photo_alt: string };
export type Page = { parties_title: string; parties_line: string; parties_credit: string; later: { words: string; until: string }[] };

const esc = (s: string) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function outside(link: string): string {
  const u = new URL(link);   // throws on nonsense, which stops the save with the address in the message
  if (!/^https?:$/.test(u.protocol)) throw new Error("not a web address: " + link);
  if (/^(www\.)?thebolditalic\.com$/.test(u.hostname) || ["ref", "source", "utm_source"].some((k) => u.searchParams.has(k))) return link;
  u.searchParams.append("ref", "thebolditalic.com");
  return u.toString();
}
const keep = (s: string) => s.replace(/ \u2014/g, "&nbsp;\u2014").replace(/\b(de|Frock) (Young|Flock)\b/g, "$1&nbsp;$2");   // a dash stays with the word before it, and "de Young" and "Frock Flock" stay on one line
const marks = (s: string) => keep(esc(s).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^\p{L}\p{N}_])_([^_]+)_(?![\p{L}\p{N}_])/gu, "$1<em>$2</em>"));
export function line(s: string): string {
  const links: string[] = [];
  const t = String(s ?? "").replace(/\[([^\[\]]+)\]\((https?:\/\/[^\s()]*(?:\([^\s()]*\)[^\s()]*)*)\)/g, (_m, words, link) => `\u0001${links.push(`<a href="${esc(outside(link))}">${marks(words)}</a>`) - 1}\u0002`);
  return marks(t).replace(/\u0001(\d+)\u0002/g, (_m, i) => links[+i]);
}
/** The words as they read, without the marks and the addresses */
export const plain = (s: string) => String(s ?? "").replace(/\[([^\[\]]+)\]\((https?:\/\/[^\s()]*(?:\([^\s()]*\)[^\s()]*)*)\)/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/(^|[^\p{L}\p{N}_])_([^_]+)_(?![\p{L}\p{N}_])/gu, "$1$2").replace(/\s+/g, " ").trim();
const paragraphs = (s: string) => String(s ?? "").replace(/\r\n?/g, "\n").split(/\n[ \t]*\n+/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${line(p.replace(/\s*\n\s*/g, " "))}</p>`).join("");

const MONTHS = ["Jan.", "Feb.", "March", "April", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
const LA = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" });
/** The day in San Francisco, 2027-01-31 */
export const day = (t: string | number | Date) => LA.format(new Date(t));
/** 2027-01-31 as Jan. 31 */
export const said = (d: string) => `${MONTHS[+d.slice(5, 7) - 1]} ${+d.slice(8, 10)}`;

// A picture in Ghost's files comes in several sizes. One from anywhere else is used as it is.
const sized = (u: string, w: number, webp = true) => u.replace("/content/images/", `/content/images/size/w${w}/${webp ? "format/webp/" : ""}`);
const ghosts = (u: string) => /\/content\/images\/(?!size\/)/.test(u);
const credit = (s: string) => esc(s).replace(/ ((?:for )?Drew Altizer Photography)/, " <br>$1");

export function look(l: Look, first = false): string {
  const d = day(l.posted_at), go = (l.buttons ?? []).filter((b) => b && b.label && b.link), to = go[0] ? ` href="${esc(outside(go[0].link))}"` : "";
  const pic = ghosts(l.photo) ? `src="${esc(sized(l.photo, 1024))}" srcset="${esc(sized(l.photo, 600))} 600w, ${esc(sized(l.photo, 1024))} 1024w" sizes="(max-width: 767px) calc(100vw - 40px), (max-width: 1020px) 42vw, 420px"` : `src="${esc(l.photo)}"`;
  const short = plain(l.words).length <= 300;   // a short entry is set larger on a computer, so there's no big white gap above and below it (Saul, Jan. 1)
  return `<article class="fw-look${short ? " is-short" : ""}" id="${esc(l.address)}">
<div class="fw-photo${l.credit_on_right ? " is-right" : ""}"><a class="fw-pic"${to}><img ${pic} alt="${esc(l.photo_alt)}" width="720" height="1000" decoding="async"${first ? ` fetchpriority="high"` : ` loading="lazy"`}></a>${l.credit ? `<p class="fw-credit">${credit(l.credit)}</p>` : ""}</div>
<div class="fw-words">
<p class="fw-date"><time datetime="${d}">${said(d)}</time></p>
<h2>${keep(esc(l.headline))}</h2>
<div class="fw-text">${paragraphs(l.words)}${go.map((b) => `<div class="kg-card kg-button-card kg-align-left"><a href="${esc(outside(b.link))}" class="kg-btn kg-btn-accent">${esc(b.label)}</a></div>`).join("")}</div>
</div>
</article>`;
}

/** The looks. As many as fit in Ghost's box (65,535 characters) go on the page itself. The rest wait in a file for "Show more looks". */
export function looks(list: Look[], older: string, room = 56000): { html: string; older: string[] } {
  const all = list.map((l, i) => look(l, i === 0)); let n = 0, used = 0;
  while (n < all.length && (n < 4 || used + all[n].length < room)) used += all[n++].length + 1;
  const rest = all.slice(n);
  return { html: `<div class="fw-looks"${rest.length ? ` data-older="${esc(older)}"` : ""}>\n${all.slice(0, n).join("\n")}\n</div>`, older: rest };
}

/** The parties. Each leaves by itself the day after its date (the page checks the clock), and so does a sentence. */
export function parties(page: Page, list: Party[], today: string): string {
  const p = list.filter((x) => x.on_date >= today), late = (page.later ?? []).filter((x) => x.until >= today), last = late.map((x) => x.until).sort().pop();
  if (!p.length && !late.length) return "";
  return `<div class="fw-head"><h2>${esc(page.parties_title)}</h2>${page.parties_line ? `<p>${line(page.parties_line)}</p>` : ""}</div>
<div class="fw-cal">
${p.length ? `<div class="fw-next">
${p.map((x) => `<article data-until="${x.on_date}"><div class="fw-shot"><img src="${esc(ghosts(x.photo) ? sized(x.photo, 600, false) : x.photo)}" width="600" height="900" alt="${esc(x.photo_alt)}" loading="lazy" decoding="async"></div>
<p class="fw-day">${said(x.on_date)}</p>
<h3>${x.link ? `<a href="${esc(outside(x.link))}">${esc(x.name)}</a>` : esc(x.name)}</h3>
${x.place ? `<p class="fw-place">${esc(x.place)}</p>\n` : ""}${x.words ? `<p class="fw-worn">${line(x.words)}</p>` : ""}</article>`).join("\n")}
</div>` : ""}
${late.length ? `<p class="fw-later" data-until="${last}">${late.map((x) => `<span data-until="${x.until}">${line(x.words)}</span>`).join(" ")}</p>` : ""}
${p.length && page.parties_credit ? `<p class="fw-foot">${esc(page.parties_credit)}</p>` : ""}
</div>`;
}
