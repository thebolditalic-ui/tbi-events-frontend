# Maintenance log

GitHub disables scheduled workflows after **60 days without repository activity**.
This repo runs `.github/workflows/render-keepalive.yml`, which pings the Render
content engine so it does not spin down. If that workflow is disabled, the events
crawler host goes cold and event pages stop refreshing.

**To reset the clock: push any commit.** Adding a dated line below is enough.
Use `[skip ci]` in the commit message so Vercel does not redeploy.

## Routing (no middleware since 2026-12-14)

There is no `middleware.js`. It ran on every request to this project and Vercel bills
middleware as Active CPU, so its three jobs moved to places that cost little or nothing:

- **Share cards for bots.** Rules at the top of `rewrites` in `vercel.json` send link-preview
  bots and crawlers asking for `/<slug>/` or `/la/<slug>/` to `api/og.js`. The bot list is the
  `user-agent` regex in those rules (one letter class per letter, so it matches any case).
  There are two rules (San Francisco and /la); change both together. Never move them below
  the page rewrites.
- **admin.thebolditalic.com/** is a plain redirect to `/dashboard` (`redirects`).
- **tbi.fyi links.** `redirects` answer the bare domain, `/donate`, anything with a dot in it
  and `/api`. Every other tbi.fyi path is rewritten to `api/banner-active.js?a=link`, which
  looks up the slug, logs the click and redirects. If a donate address changes, update it in
  `vercel.json` and in `STATIC_LINKS` in that file.

## Link previews of listings (checked 2026-12-23)

Listing links first went out through the social queue on 21 Dec 2026. The previews looked wrong
on LinkedIn, Threads and Substack. None of it came from retiring the middleware: Vercel's logs
show every crawler (Meta, Substack, X, LinkedIn) and the Bluesky poster were sent to `api/og.js`
and got the listing's own card. Three separate causes:

- **The picture, for See Tickets venues.** A listing's photo lives on the venue's or ticket
  seller's server. See Tickets (Great American Music Hall, The Chapel) sends WebP files labelled
  as form data. Meta's Sharing Debugger rejects that as "Invalid Image Content Type", so Threads
  and Substack drew the card with no picture. Fix: `shareCardImage` in `api/og.js` rewrites a
  See Tickets address to ask their own image server for a JPEG at most 1200 pixels wide (the
  address is a base64 request; we add `toFormat: jpeg`). Only `og:image` and `twitter:image` use
  it. Google's event data keeps the original address. Every other photo host is left alone:
  Meta accepted the WebP and AVIF photos we tried.
- **Do not send card pictures through wsrv.nl.** Tried on 23 Dec and taken out after 7 minutes:
  the converter's JPEGs look right to our own fetches, but Meta's debugger calls them corrupted
  ("could not be processed as an image"). The posters may still use wsrv.nl to convert a
  picture they upload themselves (LinkedIn and Bluesky do).
- **LinkedIn never looks at the page.** Its API takes the title, text and thumbnail from us, so
  the `linkedin` Supabase function reads the page itself. It used a browser-like name, got the
  general events page, and cut the title "What's Happening in SF" at the apostrophe: the card
  said "What" over the logo. Since 23 Dec 2026 (function version 8) it asks as `TBIBot`, the
  name the Bluesky poster uses, which the bot rules above send to the listing's card. It also
  reads titles up to the closing quote mark and turns codes like `&#x27;` back into characters
  (story cards used to say "Facebook&#x27;s"). To check without posting, call the function with
  `dry_run: true` from the admin Social page: it returns the card it would send.
- **Threads: listing links card properly (two tests, 23 Dec).** The first reading was that
  Threads draws a thin card because it posts before Meta has read a link it has never seen.
  Saul asked for tests, and both knocked that down. A story link Meta had no record of (checked
  in the Sharing Debugger first, without pressing Fetch) went out through the queue to Threads
  only and had its full card within a minute. Then a listing link Meta had no record of (the
  Kwanzaa Ujima listing, an ordinary JPEG photo) went out the same way at 6 p.m. and had its
  title and picture when checked ten minutes later. In every case, good or bad, Supabase's
  request log shows Meta reading the listing's page about 7 seconds into the post, so timing is
  not what differs. Left unexplained and seen once: the 21 Dec listing post (Female Trouble)
  still shows a bare address, with nothing from the page attached to it. Do not build a fix for
  that unless it happens again.
- **Reading a Threads card without a browser.** A post's public page carries the card as data.
  Fetch the permalink with a browser-like user agent and look for `"link_preview_attachment"`:
  the one whose `raw_url` is our link has `title` and `image_url`. A whole card has both. The
  bare 21 Dec card has the site's address as its title and no `image_url`.

Cards on posts already out:

- **Threads redraws from what Meta holds.** The 23 Dec listing post went out with a title and no
  picture. After the See Tickets fix and a Scrape Again in the debugger, the same post shows the
  picture. (The 21 Dec post did not fill in the same way; see above.)
- **Substack and LinkedIn keep the card they were posted with.** The 23 Dec Substack note still
  has no picture. Fixing those means deleting the post and posting it again.

To check a preview: Vercel > Logs, search the listing's address (the last hour only on this
plan) to see who asked and what they were sent, and Meta's Sharing Debugger for what Meta kept.
The debugger also takes a bare picture address, which is the quickest test of a photo host.

## The ad store (since 2026-12-14)

- **Where buyers go:** https://www.thebolditalic.com/advertise/. That's a page in Ghost (slug `advertise`) holding one
  HTML card, which loads `assets/store/store.js` from here. Its forms are `#listing`, `#classified`, `#photo-story`,
  `#feature` and `#talk`. A push here updates the page; nothing in Ghost needs touching. Copies of what's in Ghost:
  `store/ghost-card.html` (the HTML card) and `store/ghost-head.html` (the page's own code injection, which clears room
  for it, turns Mediavine off there, and holds the `noindex` line to delete once the store should be on Google).
- **Los Angeles has its own copy:** https://www.thebolditalic.com/la-advertise/. It's a second Ghost page (slug
  `la-advertise`) tagged `#la`, like `la-maps`, so the theme gives it the Los Angeles header and menu. Same script, same
  code injection with `page-la-advertise` in place of `page-advertise`, and its card says `data-city="la"`, which is how
  the script knows. Words that differ sit side by side in `store/menu.html` as `data-in="sf"` and `data-in="la"`.
  A change to the Ghost copies of the card or code injection has to be made on both pages.
- **Private pages stay here:** `events.thebolditalic.com/advertise/order`, `/fix`, `/review`, `/offer`, `/details`,
  `/receipt` and `/upgrade` (receipts, fixes, Saul's approve buttons, writers' offers) are `advertise.html`, which loads the same script. Their links carry
  private keys, so they stay off the main site, where ad and analytics scripts run. An LA order's links end in `&city=la`,
  and `vercel.json` serves those from `la-advertise.html`: the same shell under the Los Angeles header.
  `/advertise` itself, and the form addresses without an order key (`?o=`), redirect to the main site (`vercel.json`).
- **The footer's Quick Links** are Ghost's secondary menu (Settings, Navigation). "Advertise With Us" was added under About Us
  on 2026-12-15 and points to `/advertise/`; `assets/la-header.js` turns that into `/la-advertise/` on Los Angeles pages.
  The theme only shows Quick Links on screens wider than 1200 pixels. Rules in the theme's `assets/tbi/tbi-site.css` (§9) show
  the same list below that, on every page, stories included. Until 2026-12-17 those rules were a block in the site header
  code injection, and stories had no footer. A note in the code injection marks where the block was, and what it said is in
  `ghost/old/site-header-quick-links-2026-12-17.html`.
- **Redirects on the main site:** `/advertising` and `/sponsor` lead to `/advertise/`. Until 2026-12-14 the Ghost
  redirects file sent all three to the homepage: `^/advertise/?$: /`, `^/advertising/?$: /`, `^/sponsor/?$: /`.
  **This broke once already:** on 2026-12-15 a new redirects file built from an older copy brought those three lines back and
  /advertise went to the homepage until 2026-12-16. Every new redirects file has to leave out `^/advertise/?$` and point the
  other two at `/advertise/`. Browsers remember these redirects for a year, so a visitor who hit the old one may need a private window.
- **The look of Stripe's page** (our name, logo, colors) is set by `look()` in `supabase/functions/store/pay.ts`, with pictures in
  `assets/store/brand/`. Saul's Stripe account itself is under his own name. If Stripe ever refuses the look, buyers get a plain page.
  Stripe draws the logo 28 pixels tall at most (300 wide on a computer, 150 on a phone) and nothing in its settings changes that.
  So since 2026-12-21 the pay page gets `wordmark.png`, the script alone cut close, for both cities: about twice the size it
  was with a city line under it. `sf.png` and `la.png` (script plus city) are still the receipts' logos.
- **Wallets:** Apple Pay and Google Pay need no code here. They ride on "card" and show on Stripe's page when the buyer's
  browser has one set up. Whether each is offered at all is a switch in Stripe: Settings, Payments, Payment methods, the
  "Default (Your account)" configuration. Apple Pay was on; Google Pay was off until 2026-12-21.
- **Page watch:** once an hour the store checks that `/advertise/` and `/la-advertise/` still open, and emails Saul if one redirects or is gone.
- **Making the Stripe key again:** this link opens Stripe with the name and the nine permissions filled in. Saul clicks Create key,
  copies it, and pastes it in Supabase (Edge Functions, Secrets) as `STRIPE_SECRET_KEY`. Nobody else handles the key.
  `https://dashboard.stripe.com/apikeys/create?name=The%20Bold%20Italic%20ad%20store&permissions[0]=rak_checkout_session_write&permissions[1]=rak_customer_write&permissions[2]=rak_invoice_write&permissions[3]=rak_charge_write&permissions[4]=rak_payment_intent_read&permissions[5]=rak_balance_read&permissions[6]=rak_webhook_write&permissions[7]=rak_product_write&permissions[8]=rak_plan_write`
- **To change words, looks or forms:** edit `store/menu.html`, `store/style.css` or `store/app.js`, run
  `node tools/build-store.js`, push. Never edit `assets/store/store.js`, `advertise.html` or `la-advertise.html` by hand. It all draws inside
  a shadow root, so the Ghost theme can't restyle it and it can't restyle the theme.
  The envelope and the people with phones are drawn by `store/art/spots.py` (how to run it is in `kit.py`). Four
  storefront pictures that were on the page briefly are kept in `store/art/unused/`.
- **The example links are typed in by hand** in `store/menu.html` (the two `ul class="eg"` lists). View counts are the
  ones in `analytics_posts` on 2026-12-15, rounded down. Facebook links must be `facebook.com/TheBoldItalic/posts/<id>`:
  the numeric page address we store can come up as "content isn't available". LA has no photo stories yet, so its third
  one is Tartine, which has bakeries there. The three reviews are Saul's picks and the page doesn't call them sponsored.
- **The included classified:** a photo story or a feature comes with one. Once they've paid, the receipt and the
  confirmation email send the buyer to `/advertise/ad?o=<their order key>` to write it, at no charge. It's an ordinary
  classified order with `parent_id` set to the bigger one: it takes a real spot in an email, and Saul approves it the
  same way. If they forget, the store reminds them 2 and 7 days after paying.
  Refunding the bigger order takes the classified down with it, and turning only the classified down lets them write
  another.
- **Numbers:** prices, open dates, subscribers and X followers are typed in on the Orders tab. Facebook, Instagram and
  Threads followers refresh themselves every week.
- **Saul:** `/orders` (Site menu) is `orders.html`. It reads the `store_*` tables in Supabase.
- **Approvals (since 2026-12-16):** nothing a stranger sends goes up by itself. A free listing, and a paid ad once it's paid,
  sits in `store_orders` with status `review` until Saul answers. Everything waiting shows in one pane, in two places:
  the Dashboard, right under "Reading right now" ("You have N events to approve", plus the "Listings waiting for approval"
  tile and the browser tab's title) and the top of the Events page. Both load `assets/admin-pending.js`, so they can't drift apart. Approve puts it on its city's calendar;
  Decline asks for an optional note first and refunds a paid one; "Look it over" opens the full review page, where he can
  ask for a change. The same three answers are in the emails and on Orders.
  **What it costs:** the pane reads `store_orders` straight from Supabase with the signed-in session (the `admin_all`
  policy), and the buttons call the `store` function on Supabase. No Vercel function, no middleware, and photos come from
  Supabase storage. It looks again every two minutes while the tab is in view. Keep it that way.
- **An order's own pages (since 2026-12-21):** every order page has "View order details" next to "Back to the menu", and a paid
  one has "Print receipt". Both are private pages like the order page: `/advertise/details?o=…` and `/advertise/receipt?o=…`.
  - **Details** shows the order (number, date, what, when it runs, what was paid and how, where it stands) and every field the
    buyer filled in. They can change the fields and save. What they can't change: the date we run it, the price, the product.
    The rules live in one place, `canChange()` in `index.ts`, and the page only follows them:
    not read by us yet → the change goes straight in. Already approved (a classified more than three days from its email, or a
    listing that isn't over) → the change goes back to Saul, the approved version stays up until he approves again, and a
    classified waits outside the email's draft meanwhile. Saul gets a "Changed: …" email and the pane marks it "They changed it".
    Approved photo stories and features, anything within three days of its email, and anything that already ran are read-only
    and say to email Saul. If Saul asked for a change, the details link opens his note and the fix form instead.
  - **Receipt** is drawn in the browser from the same order. Print prints only the receipt (the script hides the site around it).
    Save as PDF writes a real file with `assets/store/vendor/jspdf.umd.min.js` (jsPDF 4.2.1, MIT), which loads only when
    somebody clicks the button. No Vercel function and nothing on the engine. Its built-in type can't draw emoji or non-Latin
    alphabets, so a receipt with those opens the print window instead and says so.
  - The engine keeps a few notes of its own inside `details`: which card paid (brand and last four only), what the photographer
    cost, how many times the buyer changed it. `KEPT` in `index.ts` lists them; they survive a fix or a change and the buyer's
    page gets them as separate fields.
  - Stripe's own emailed receipt takes its "contact us at" address from Stripe: Settings, Business, Public details, Customer
    support email. It's saul@thebolditalic.com since 2026-12-21. The public business name there is still Saul's own name.
- **A free listing made into a classified (since 2026-12-21):** a listing's page has "Make it a classified in our
  newsletter, $100". It opens `/advertise/upgrade?o=<the listing's key>`, a private page that says what the $100 buys,
  shows the event as they sent it, and asks only for what a classified adds: fifty words, a link for the button, which
  email. Name, date, place and photo come from the listing. Paying makes an ordinary classified order whose
  `upgrade_of` column points at the listing's order.
  - The two share one spot on the calendar. Approve the classified and the listing is settled with it (no second email
    to the buyer); if the listing was already up, its page becomes the paid one at the same address. Refund the
    classified and the free listing goes back up as itself.
  - While they share, the listing is changed through the classified ("This listing is your classified now…").
  - In the approvals pane the classified wears "Upgrade of their free listing" and the listing's row says to approve the
    classified instead.
  - A classified for the other city doesn't share: it gets its own spot there and the listing stays in line here.
  - The code: `upIntro()` and the `upgrade` page in `store/app.js`; `whole()`, `canNow()` and the `order` action in
    `index.ts`; `approve()`, `paidVersion()`, `leaveCalendar()` and `pull()` in `run.ts`.
- **No limit to an email (since 2026-12-21):** an email takes as many classifieds as people buy. The form shows its
  dates with no count, nothing says "spots left" or "sold out", and an unpaid order holds nothing. Until that day an email
  took three, and unpaid tries counted against them for a while. The rule lives in the database functions `store_place`
  and `store_move`, which skip the count for an `email` date; `capacity` on those rows and `email_spots` in settings are
  leftovers nobody reads. A photo story's week still takes one, and still says Open or Taken.
- **What a listing must have:** a photo, what it's called, the date, the address, what kind of event it is, a
  description, and the sender's name and email. The link is optional, and since 2026-12-21 so is the venue's name: an
  event with only an address goes up with the address and no place name, and an ad's email line leaves out "at …".
  The form (`check()` in
  `store/app.js`) names everything that's missing in one "Not quite yet" box; the engine (`eventBits` and `readOrder` in
  `index.ts`) refuses the same things, so skipping the form doesn't help.
- **No link, no button:** a listing without a link is saved with an empty `ticket_url`, and the event page
  (`ctaHTML` in `index.html`, so `la.html` too) draws "More Info & Tickets" only when there is one. The form's preview does the same.
- **Photo sizes:** the form shrinks every photo in the browser before it uploads (`shrink()` and `CAP` in `store/app.js`):
  a listing or classified photo is 1600 pixels at most and under 450 KB, the classified's square is under 150 KB, a photo
  story's are under 1.2 MB. If a picture is still too heavy at the lowest quality, it's made smaller until it fits.
  The engine then looks at each uploaded file (`seen()` in `index.ts`) and refuses an order whose photo is missing, isn't a
  JPEG, PNG or WebP, or is over 2 MB. Photos live in the public `store` bucket in Supabase under `o/`. The bucket's own
  ceiling stays at 8 MB because `borrow()` copies story art into `b/` for banners. Photos from forms nobody finished stay
  there; nothing deletes them.
- **Engine:** `supabase/functions/store/` does orders, Stripe, emails, approvals, Ghost drafts and results. The live
  Supabase function named `store` is a short loader pinned to one commit of that folder. To change it: edit, push, then
  redeploy the loader with the new commit id, with the JWT check left off (the code does its own).
  It runs its own housekeeping every ten minutes (cron job `store-tick`). Nothing here uses Vercel functions.
- **Email (Resend, connected 2026-12-21):** the store's mail goes out through Resend as
  "The Bold Italic <store@thebolditalic.com>". The Resend account that holds the verified domain is the one Saul opens
  with **Log in with GitHub**. "Log in with Google" as saul@ opens a second, empty account made by mistake on 2026-12-21;
  it has a pending claim on the domain that must never be completed, because finishing it would pull the domain out of
  the working account. The key is named "The Bold Italic ad store": sending only, limited to thebolditalic.com.
  The plan is Free: 3,000 emails a month, 100 a day. Past that, mail waits in `store_mail` and goes out later.
  To make the key again: Resend, API keys, Create API key (Sending access, thebolditalic.com), then paste it in
  Supabase (Edge Functions, Secrets) as `RESEND_API_KEY`. Nobody else handles the key.
  DNS for it (at Namecheap) was already there: `send` MX and SPF, and `resend._domainkey`.
- **Keys:** `STRIPE_SECRET_KEY` and `RESEND_API_KEY` are Supabase function secrets. Once the Stripe key is there, the
  store registers itself with Stripe on the next ten-minute run.
- **Two calendars:** the listing and classified forms ask "Which calendar?" and save it as `details.city` (`sf` or `la`).
  The engine files an approved Los Angeles event in `la_events`, under its part of town, and a San Francisco one in
  `events`. They never cross. Both calendars have two pills under the intro (`HEADER_PILLS` in `index.html`): the free
  listing form and the store. `tools/build-la.js` points Los Angeles's at `/la-advertise/`, where the form starts on
  Los Angeles.
- **Pinned editor's picks:** every paid ad gets one at the top of its own city's calendar, from the day its email goes out
  until the event is over, for a month at most. A place gets the month and links to its own site. A finished feature gets a
  second one, for the story. They come from `store_pins` (each has a `city`), which only hands out the ones running today,
  and they always say both "Editor's Pick" and "Sponsored". They don't touch the `editors_pick` checkbox in the admin,
  so Saul's own picks stay his.

## The footer on pages outside the main site (since 2026-12-17)

- **On the main site itself** the footer is the theme's, and story pages have shown it since the same day (round 29; see
  "The Ghost theme that is live").
- **What it is:** the main site's footer (the dark band with the logo, Quick Links and the newsletter box) is drawn by the
  Ghost theme. The events pages here and games.thebolditalic.com are separate sites, so they get the same footer from one
  file, `assets/tbi-footer.js`. It draws inside a shadow root: the page can't restyle it and it can't restyle the page.
- **Which pages ask for it:** one `<script defer src="/assets/tbi-footer.js"></script>` line in the `<head>` of `index.html`
  and `disclosures.html` (so `la.html` and `la-disclosures.html` get it from `tools/build-la.js`), in the order pages'
  shell in `tools/build-store.js`, and in the four pages of the games site (repo `tbi-games`: the hub and each game's page),
  which load it from `https://events.thebolditalic.com/assets/tbi-footer.js`. A page shown inside another page gets none.
- **Los Angeles:** a page under `/la`, an order link with `city=la`, the games site under `/la/`, or a script tag that
  says `data-city="la"` gets the Los Angeles logo, and its links stay on the Los Angeles side ("Advertise With Us" to
  `/la-advertise/`, "Sign up" to the Los Angeles sign-up, `#la` on the pages both cities share). That list of shared pages is
  `SHARED`, in this file and in `assets/la-header.js`. Change both.
- **Quick Links** are read from Ghost (Settings, Navigation, Secondary), once a day per reader, so a change there reaches
  every footer by itself. The list typed into the file is only what shows until Ghost answers.
- **This week's events and this week's horoscope (since 2026-12-28)** are the second and third Quick Links, on every page of
  the main site, the events pages and the games site: `/what-to-do-in-san-francisco-this-week/` and
  `/your-san-francisco-horoscope/`. Ghost's list names San Francisco. On the Los Angeles side `WEEKLY` in `assets/la-header.js`
  (main site) and in `assets/tbi-footer.js` (events and games) turns both, name and address, into the Los Angeles ones.
  They are there for Google as much as for readers: until then nothing on the site linked to those four pages, and Google
  had never found the San Francisco events one. Keep them if the footer is ever rebuilt.
- **The newsletter box** sends Ghost the same sign-up request Ghost's own form sends. Ghost emails the reader a link to
  confirm, and the member's "Signup info" in Ghost names the page they signed up on. If Ghost can't be reached from the
  page, the box offers the sign-up on the main site. On Los Angeles pages it says so and signs people up for the Los Angeles
  list; see the next section.
- **The look** is the main site's own: every rule that touches the footer there, read off thebolditalic.com on 2026-12-17
  and checked against it element by element at fifteen screen widths, San Francisco and Los Angeles. Nothing keeps it in
  step by itself. If the main site's footer is redesigned, the `CSS` block in the file is what to bring up to date.
- **What it costs here:** one small file. `vercel.json` lets browsers keep it for an hour, so a change to it can take an
  hour to reach someone who was just on the site. The typefaces come from fonts.bunny.net, which these pages already use.
  `assets/fonts/` holds copies of the main site's own font files that are only fetched if that service is down.
- **Space above the band:** `data-gap="0"` on the script tag sets it in pixels (the games pages use it; they have their own
  padding). Without it the footer keeps the main site's 70 pixels, 50 on phones.
- **A new page:** add the script line. **To take the footer off a page:** remove it.

## The Los Angeles email list (since 2026-12-26)

- **What it is:** a list of its own in Ghost (Settings, Newsletters) called **The Bold Italic Los Angeles**, address `los-angeles`.
  Ghost's plan allows three lists and all three are in use: the main one, San Francisco Horoscopes and this. It was "Los Angeles
  Horoscopes" for one evening, with nobody on it, until Saul asked for a Los Angeles list and there was no slot left. A fourth
  list means Ghost's next plan up.
- **What people on it get by itself:** the Los Angeles horoscope, on Mondays. **Not the event roundups any more.** They went to it from
  2026-12-26 to 2027-01-01, and one was sent, on Dec. 28. The weekday and weekend stories that took their place are website only
  (Saul, 2027-01-01: "scheduled for website publish, not email").
- **What Saul sends:** any story he emails to it. Ghost's publish screen starts on the main list, so an email meant for Los
  Angeles has to be switched to this one there.
- **Never archive or delete it.** The Monday horoscope email names it (Supabase function `horoscope-daily`), and Ghost refuses to send to
  a list that is gone. More in the Supabase table `claude_runbook`, rows `los_angeles_email_list` and `standing_horoscope_page`.
- **Every way to sign up on a Los Angeles page leads to it:** the menu, the phone menu's Subscribe button, the floating Subscribe
  button, the footer's Sign up link and newsletter box, "become a paid subscriber" under stories, and the horoscope box.
  San Francisco pages sign people up for the main list, as before.
- **The link to hand out:** https://www.thebolditalic.com/la/#/portal/signup
- **How it works on thebolditalic.com:** the theme, §19 in `assets/tbi/tbi-site.js` (copy: `ghost/theme-rounds/round83-la-sign-up.js`,
  which opens with its own notes). It changes what Ghost's sign-up window is told about the site's name, the plans and the lists.
  Prices and wording still come from Ghost, with "San Francisco" turned into "Los Angeles". The horoscope box is
  `partials/tbi/horoscope-signup.hbs` (copy beside the other).
- **How it works on the events and games sites:** the menu links are in `SWAPS` in `tools/build-la.js` and `MENU` in the games
  pages. The footer is `LIST`, `JOIN`, `LA_WORDS` and `signUp()` in `assets/tbi-footer.js`.
- **People who already get our email** are the odd case. Ghost emails them a sign-in link and skips the list they asked for. So that
  link comes back with `?list=los-angeles`, and §19 adds the list to their account. What they already get stays as it was.
- **Signed-in readers** see their email settings, with Los Angeles on top, instead of the sign-up window. To see what a new reader
  sees, use a private window.
- **Renaming the list** in Ghost is fine; everything finds it by its address. If the address changes, change it in `SLUG` (theme §19),
  `LIST` (`assets/tbi-footer.js`) and the `list="slug:[...]"` in the theme's `default-post.hbs` and
  `page-your-los-angeles-horoscope.hbs`.
- **Tested** on a private copy of Ghost 6.84 with a mail catcher, each way of signing up, as a new reader, as someone on the main
  list, as someone who had left every list, and signed in. On the live site everything was tried up to the request that sends the
  email.
- **To undo:** activate round 81 in Ghost, rename the list back (name "Los Angeles Horoscopes", address `los-angeles-horoscopes`),
  and revert the commits "Los Angeles pages: ..." of 2026-12-26 here and in `tbi-games`. By then people may be on the list, and
  they signed up for more than horoscopes.

## Pages both cities share (since 2026-12-15)

- About Us, staff, Pitch Please, How to Write, the privacy policy, the independent media statement and the ethics policy exist
  once, with the San Francisco header. Opened with `#la` on the end they wear the Los Angeles header and menu, copied live
  from `/la/`. Google ignores `#la`, so there are no duplicates.
- `assets/la-header.js` does it. Ghost loads it from Settings, Code injection, Site header: the block marked
  "Los Angeles header on shared pages" (copy in `ghost/site-header-la.html`). It also runs on every page that already has the
  Los Angeles header, where it adds `#la` to links to shared pages and sends "Advertise with us" to `/la-advertise/`.
  San Francisco pages never load it.
- **To share another page:** add its address to `SHARED` in `assets/la-header.js` and push.
- **To jump to a heading with the Los Angeles header:** `/some-story/?to=the-heading#la`. `jump()` in the same file does it.
- **AI Disclosures (since 2026-12-29)** is shared too. Its text links to San Francisco pages; `disclosures()` in
  `assets/la-header.js` sends them to the Los Angeles ones (events, games, the Dec. 21 to 27 roundup as an example, and any section page listed in `SECTIONS`; a single story gets `#la`) when it's opened with `#la`.
- **One sentence changes with the header (since 2026-12-20).** About Us says "on the brains and lips of San Franciscans.
  (And Los Angeles.)" From the Los Angeles side it reads "on the brains and lips of Angelenos. (And San Francisco.)", with
  San Francisco linking to the main homepage. The page in Ghost keeps the San Francisco wording; `words()` in
  `assets/la-header.js` makes the switch, and finds the sentence by its wording. If that sentence is rewritten in Ghost, the
  Los Angeles side shows the new sentence as written until `words()` is updated to match.
- **To undo all of it:** delete that block from the site header. Until 2026-12-15 only About did this, with its own script,
  kept in `ghost/old/about-la-header-2026-12-14.html`.

## Happy 2027, a New Year header that ends by itself (Jan. 1 to 3, 2027)

- **What it is:** a foil curtain, balloon numbers that say 2027 and matching colors on every public page of thebolditalic.com, the
  events site and the games site. San Francisco is ruby and gold, Los Angeles is purple and gold. Saul picked it on Jan. 1.
- **It ends at 12:00 a.m. Pacific on Monday, Jan. 4, 2027.** Every page checks the clock when it opens and every 20 seconds after
  that, so nobody has to switch anything off. From then on the code is still there and does nothing.
- **Left out on purpose:** the Horoscopes section (any page with `tbi-hz` on its body) and Frock Flock (`/frock-flock/` and its
  old addresses). They keep their own headers; Saul asked for that. Stories tagged Frock Flock do get it. Games and listings shown inside a
  story don't. The admin pages never had it.
- **Where it is:** one block, from `<!-- TBI Happy 2027` to `<!-- /TBI Happy 2027 -->`. In Ghost it's the last thing in Settings, Code
  injection, Site header. Here it's in the `<head>` of `index.html`, `disclosures.html` and the story page in `art/`, and
  `tools/build-la.js` and `tools/build-store.js` carry it to the Los Angeles pages and the order pages. In `tbi-games` it's in the 13 pages with a header.
  The theme wasn't touched, so a new theme round can't undo it or carry it along.
- **The footer on events and games** (`assets/tbi-footer.js`) takes its colors from the block while it's on (`--ny`, `--ny-foot`,
  `--ny-cream`, `--ny-gold`) and uses its own otherwise. Those four can stay in the file.
- **The pictures** are in Ghost's file storage, `content/files/2027/01/ny27-*.webp`, so Vercel never serves them.
- **To take it out:** delete the block in Ghost and in those pages, then run `node tools/build-la.js && node tools/build-store.js`. A copy is in `ghost/old/happy-2027.html`.

## Header themes: the picture across the top, with dates and a default (since 2027-01-01)

- **What it is:** one picture across the top of every public page of thebolditalic.com, the events site and the games site, with colors to match
  (buttons, drop caps, quote bars, hairlines, the search button, the footer). Saul picked them from a canvas of 15 on Jan. 1: the **wild parrots
  are San Francisco's default** from Monday, Jan. 4, 2027, when Happy 2027 ends, and nine holidays take over on their dates in both cities. He
  passed on Halloween. Raw denim, Painted Ladies, International Orange, Ocean Beach and the old city illustration are the other choices for the
  default. Los Angeles keeps the header it had ("the LA side looks good to me") and only changes for holidays.
- **The birds come three ways** (since the evening of Jan. 1), all choices for the default: on a wire (`parrots`, the default), on white Victorians
  (`rooftops`) and on painted ladies (`steiner`). Saul likes the wire as the default but not its thick black line on computers, "in a layout that uses
  lines", so he asked for rooftops, white "like the menu beneath" or painted. The white houses are see-through where they're white: on
  computers the white menu shows through, on phones the cream page. He also wanted more birds on phones; each has eight there, plus the one on the logo.
- **Saul changes it in the admin:** Site, Headers (`/headers`, `headers.html`). The default, each header's first and last day, which city, on or off,
  and a link to see any of them on the real site. Dates are filled in through 2031. If two overlap, the one that starts later wins.
- **His rules for new ones:** no words in the picture (2027 was the exception), and the bottom edge is the point: fringe, pearls, clouds, a wire with
  birds on it. Loose ends hang over the white menu bar. An illustrated border is a last resort.
- **To see one early:** `?look=lion` on any page of any of the three sites shows that theme in that tab until you close it or press the button at the
  bottom left. The names: parrots, rooftops, steiner, denim, ladies, bridge, tide, lion, valentine, clover, pride, fourth, pie, knit, hanukkah, mirror; city is the old picture.
- **Who doesn't get one:** the Horoscopes section and Frock Flock keep their own headers (Saul). Games and listings shown inside a story have none.
- **How it works.** Saving calls the edge function `site-looks` (copy in `supabase/functions/`), which writes the tables `site_look_runs` and
  `site_look_defaults` and publishes one small file of dates and colors in two places:
  1. The hidden Ghost tag `#site-looks`, in its code injection. The theme prints it into every page (`partials/tbi/looks.hbs`). **The tag has to stay
     on a published page or Ghost can't find it; it's on About.** If it ever comes off, the admin says so when he saves, and the site uses the copy
     of the schedule that is built into the theme.
  2. `site-assets/looks.json` in Supabase storage. The events and games pages carry a copy and look for a newer one every six hours, in the
     reader's browser. No Vercel function runs and Vercel serves none of the pictures.
  The page works out the rest from the reader's clock, so nothing has to run when a holiday starts or ends, and a page left open changes too.
  Every save is kept in `site_look_saves` with how things stood before it.
- **Where the code is:** `tools/headers/` has the source (`looks.css`, `picker.js`), `build.js` puts it into the pages of both repos and makes the theme's
  partial, `check.py` looks at the live sites on any date. In the theme it's rounds 121, 122 and 124: `looks.hbs` (new), one line in `hz-none.hbs` and a part "city" in
  `editions.hbs`. In the pages it's the block from `<!-- TBI header themes` to `<!-- /TBI header themes -->`; `build-la.js` and `build-store.js` carry it along.
  A new public page on the events or games site needs `node tools/headers/build.js` (or with `../tbi-games`).
- **To change the code:** edit the source, run `build.js` for both repos, and make a theme round with `build.js --theme FILE`. To change only dates or the
  default, use the admin.
- **To add a theme:** the pictures go to Ghost's files as `<stem>-d.webp` (2160 wide, seen at 1440), `-w.webp` (3200, seen at 2560, for big screens), `-m.webp` (960, seen at 480,
  phones), `-logo.webp` (680, the logo in its colors) and `look-th-….webp` (800 by 146, for the admin). Add a row to `site_looks` (copy one that's there), then
  Save in the admin. `flags` in the row adds up: 1, the logo has colors of its own; 2, a bird sits on the logo (`-top.webp`); 4, tablets (481 to 1200 wide) get a
  picture of their own (`-t.webp`, 2160, seen at 1440), for when something tall would stand behind the menu and search buttons, which move with the screen's width. Kind `year` makes it a choice for the default, `holiday` only for dates. Pictures are kept for a year by browsers, so a changed picture needs a new name (for the admin's small one, put it in the row as `th`).
- **The parrot on the logo** sits on top of the "l" in Italic (Saul, Jan. 1: in the gap beside it, it looked "perched in empty space"). It's a picture of its
  own, placed in `looks.css` (`look-extra`): the bird stands behind the letters and its claws are drawn a second time in front. If the logo ever changes, move it.
- **How the pictures were made:** `tools/headers/art/`.
- **To undo all of it:** activate theme round 120, and `node tools/headers/build.js --remove` (and with `../tbi-games`), then push both.

## The menu: two rows on every page (since 2026-12-26)

- **What it is:** Saul asked for the public menu to work like the admin's Social page, a main menu with a white row under it.
  Top row: About Us, Going Out, I love SF, Food & Drink, LGBTQ+, Get Our Newsletter. Second row: Maps, Games, Made-Up Charts,
  Frock Flock (San Francisco only, since 2026-12-31; Frock Watch for its first day), Horoscopes ("Horoscopes & Astrology" until 2026-12-31), then Instagram, Facebook, Threads, Twitter and Bluesky as icons. The order is his. No line under the
  second row, also his pick. "Made-Up Charts" keeps its hyphen everywhere (his call, 2026-12-28, after trying it without one on 2026-12-27); the tag in Ghost is named the same. Both rows
  show from 1201px up. Narrower screens have all of it in the slide-out menu.
- **There are two copies, so a change to the menu is made twice:**
  1. **thebolditalic.com:** the items come from Ghost, Settings, Navigation. The first six are the top row and everything after
     them is the second row, so drag an item past the sixth place to move it down. The icons are in the theme
     (`partials/tbi/menu-social.hbs`), the look is §19 in `assets/tbi/tbi-site.css`.
  2. **Everything else** (events, disclosures, the order pages, the story page in `art/`, the hub and every game on the games site): `tools/menu.js`.
     A new game's page has to be added to `PAGES` near the end of that file, or it keeps an old menu.
     Edit the lists at its top, then `node tools/menu.js && node tools/build-la.js && node tools/build-store.js` here and
     `node tools/menu.js ../tbi-games` for the games site. `--check` says whether a page is out of date. Don't edit the menu in
     the pages themselves; the next run overwrites it.
- **Los Angeles:** every item goes to its Los Angeles version. Get Our Newsletter opens the Los Angeles sign-up (see "The Los
  Angeles email list"). Made-Up Charts goes to `/la-made-up-charts/` and Horoscopes to
  `/horoscopes/la/`, which draws the Ghost page `/la-astrology/`. Both are Ghost pages with the hidden tag `#la`, each with a template of its own. Made-Up Charts lists the
  Los Angeles stories first and then the rest, like `/la-lgbtq/`, and its canonical address is the San Francisco tag page, so Google
  sees one list. The Los Angeles horoscopes were the same until 2026-12-31. Now they have their own home, so it stands on its
  own address; don't point it back at San Francisco's. A new item with a Los Angeles version needs a line in four places: `partials/tbi/menu-item.hbs` with
  `editions.hbs` and `edition-la.hbs` in the theme, `SWAPS` in `tools/build-la.js`, and `MENU` in the four games pages.
- **On the horoscopes and Frock Flock pages** "TBI Homepage" takes the place of About Us, since 2027-01-01. The theme does that, not Ghost's
  Navigation; see "The way back to the site" under Horoscopes.
- **An item for San Francisco only (Frock Flock is the first)** has to be kept out of Los Angeles in four places: its own part in
  `partials/tbi/editions.hbs` that prints nothing on Los Angeles pages, two empty `SWAPS` lines in `tools/build-la.js`, the
  `.tbi-la` line in the styles in `tools/menu.js` (the games pages are one page for both cities), and `SF_ONLY` in
  `assets/la-header.js`. Without the last one, About Us and the other shared pages keep the San Francisco menu when they're
  opened from Los Angeles, because that script swaps the menus item by item and gives up when their lengths differ.
- **Pages both cities share** copy their Los Angeles menu from `/la/` and keep it for the visit. When the menu gains, loses or
  renames an item, raise the number in `KEEP` in `assets/la-header.js`, or someone in the middle of a visit sees the old one.
- **The slide-out menu closes itself** when the window gets wide enough for the full menu. Left open, it used to keep the page
  pushed over and dimmed.
- **Horoscopes opens the horoscopes section** (see "Horoscopes, a section of its own" below) at `/horoscopes/`, and at
  `/horoscopes/la/` on Los Angeles pages. Until 5 p.m. on 2026-12-31 it was `/tag/astrology/`, which forwards there now. The tag is
  still named Astrology, and older astrology stories are filed under it. To point the item somewhere else, change the link in both copies above, and the old address in the "menu: Horoscopes" line of `tools/build-la.js` to match.
- **Each city's horoscopes stay on that city's page** (since 2026-12-26, theme round 69).
- **The search button at the top right (since 2026-12-26)** is on every page in copy 2 as well. It is the main site's: same circle,
  same spot at every width, same pop-up, which is Ghost's own search. So it finds stories, writers and tags, not event
  listings; the events page keeps its "Search events..." box for those. `tools/menu.js` stamps the button, its styles and its
  script along with the menu. It costs these sites nothing to speak of: the script comes from Ghost's file host and the list of
  stories from Ghost, and that list is only fetched once someone reaches for the button. A page shown inside another page
  has no header, so it doesn't load the search either. If the main site moves to a newer search (look for `sodo-search@` in its
  page source), change the number in `SODO` in `tools/menu.js` to match. To take the button off: revert the two commits named
  "Search button", one here and one in `tbi-games`.
- **On an iPad held upright (since 2026-12-26)** the header on the pages in copy 2 sits where the main site's does: logo row 20px
  lower than before and centered, menu button at the same spot. They used to get the phone layout there. It is the `TABLET_CSS`
  block in `tools/menu.js`, 768 to 991px wide. Held sideways it already matched. The artwork behind the header keeps a slightly
  stronger fade than the main site's, because the events intro and the "All games" link sit on top of it. The same block makes
  the menu icon black at every size, phones included, like the main site's. It used to be dark gray on phones and upright iPads.
- **Not included:** the "Missing story or content" page on thebolditalic.com. It never had a menu.
- **To undo:** thebolditalic.com is in "The Ghost theme that is live", round 65. For the rest, revert commits `2dd8da9`,
  `5955277`, `666c16c`, `6588510` and `c6725fc` here and `f36a933` in `tbi-games`.

## Frock Flock (since 2026-12-31, a page of its own since 2027-01-01, called Frock Watch until that evening)

- **What it is:** a San Francisco series and section at `/frock-flock/`, second menu row, after Made-Up Charts, on every page except the
  Los Angeles ones. Any story with a passage on what somebody wore carries the tag Frock Flock, last in its tags so its main tag stays what
  it was. 51 stories since 2023 have it; Saul went through them one by one on 2026-12-31. How they were picked, and which were left out or
  taken out, is in `claude_runbook`, row `frock_flock`.
- **The name.** Saul renamed it on 2027-01-01 at 9:12 p.m. The page, its address, the menus on all three sites, the tag, the notes on
  stories, the search title, the share picture and the two stories that said the name changed at about 9:25 p.m. What nobody sees kept the old
  name on purpose: the tables `frock_watch_*`, the edge function `frock-watch`, the hidden tag `#frock-watch-looks`, the secret
  `frock_watch_key`, the file `frock-watch-older.json`. **Every old address still works:** `/frock-watch/`, `/tag/frock-watch/`,
  `/tag/frock-flock/` and the eight addresses the looks had as Ghost pages all forward to `/frock-flock/`, and `#frock-watch` at the end of a
  story's address still lands on the clothes.
- **The page** is Saul's pick from a mockup (Jan. 1): the emerald header with pearls, the looks, "More fancy parties coming up", "Join the
  flock" and "From the archive". Nothing on it is typed into the theme. What Saul wants in a look, and what he doesn't, is in
  `claude_runbook`, row `frock_flock`. Read that first.
- **The parrots on the header** (Saul, Jan. 1: "Keep the pearls. Keep the satin. But add the parrots of telegraph hill that are illustrated in the
  new headers", one of them "perched on the L of Italic") are the birds of the header themes, drawn again for this page. The one on the l is part of
  the logo picture (`logo-flock.webp`). The ones on the pearls are `flock-2.svg` (phones: `flock-m.svg`), with the feet of the sitting ones on top of the
  pearls in `claws-2.svg` and `claws-m.svg`. The drawing code is in `tools/headers/art/flock/`; `fw-part.hbs` says which layer is which. Browsers keep
  the files in `assets/tbi/fw/` for a year, so **a changed picture needs a new file name**, there and in `tbi-fw.css`.
- **The looks and the parties are rows in Supabase, never Ghost pages.** They were nine Ghost pages for an afternoon, and Saul had them taken
  out the same day ("Frock Watch should not have had numerous separate pages made in ghost"). Tables: `frock_watch_looks`,
  `frock_watch_parties`, and `frock_watch_page` for the words around the parties. **Changing a row changes the page by itself, in about three
  seconds.** No other step.
- **Saul adds and changes all of it at `admin.thebolditalic.com/frock-flock`** ("I think it belongs in Content Creation next to Audit", Jan. 1). It's `frock-flock.html`
  here, live since 2027-01-01, 10:15 p.m.
  - What's on it: the looks in the order the page shows them, with Edit and Hide, a line where "Show more looks" begins, the ones taken off with Bring back; the
    parties, with the ones that are over; the words around the parties; how many people joined the flock, with a list to download.
  - A look is written on the page's own design: the sheet asks for the live `tbi-fw.css`, as `?v=admin-<date and hour>`. Ghost hands out an old copy for any other
    way of asking. "See it first" shows it drawn by the same code that draws the page, for a computer and a phone. A date ahead of now makes a look wait.
  - The photo is cut in the browser (looks 18 by 25, up to 1440 wide; parties 2 by 3, up to 1200) and goes to Ghost's files through the edge function, so nobody has to open Ghost.
  - Everything goes through the edge function `frock-watch`, which checks who is signed in, refuses what the page can't show (a link that isn't one, no photo), says so in
    plain words, saves, publishes and looks whether the page has it. If a row was changed somewhere else meanwhile, it refuses instead of writing over it.
  - **Nothing is ever lost.** `frock_watch_history` keeps how every row stood before each change, whoever made it, and "Earlier versions" in the sheet brings one back. "Take it
    off the page" keeps the row. Writing that wasn't saved is kept in that browser and offered again.
  - It costs Vercel nothing beyond the page itself: the browser talks to Supabase.
- **To add a look by SQL instead:** put the photo in Ghost's files (cut 1440 x 2000), then add a row:
  `insert into frock_watch_looks (headline, words, buttons, photo, photo_alt, credit) values (...)`. `words` is plain text: an empty line
  between paragraphs, `**bold**` for names, `_italic_`, `[words](https://link)`. `buttons` is `[{"label": "...", "link": "https://..."}]`, and the
  photo opens what the first one opens. It goes on top, dated today. Four show, and "Show more looks" opens three more at a time.
  `posted_at` in the future makes a look wait until then. To hide one: `is_on = false`. To take one off for good, fill in `removed_at`; rows are
  kept. Each column has a note on it in Supabase.
- **The credits** are small white boxes on the photos, bottom left. Cut the photo so the bag or shoes the text talks about aren't in that
  corner, or set `credit_on_right` and the box goes to the other side. The box takes up half the photo's width, on computers and phones alike, so look
  at the photo again after moving it.
- **The parties** are in `frock_watch_parties`, one row each, in order of date. A party leaves the page by itself the day after its date. The
  sentences under them are in `frock_watch_page.later`, each with a date of its own.
- **Did it work?** `select * from frock_watch_log order by id desc limit 3`. `ok` and `on_the_page` should be true; if not, `note` says what was
  wrong (usually a link that isn't one), and the page stays as it was. `select frock_watch_publish()` tries again by hand.
- **How the rows get onto the page.** Any change in those tables calls the edge function `frock-watch` (copy in `supabase/functions/`, with the tables in `tables.sql` and what the
  admin page added in `admin.sql`). Saves from the admin page say so with a header, `x-frock-quiet`, because that function publishes them itself. It turns
  the rows into the page's HTML and puts it in the code injection of a hidden Ghost tag, `#frock-watch-looks`, the same trick as `#site-looks`:
  looks in the header code, parties in the footer code. The theme prints both (`tag-frock-flock.hbs`, `partials/tbi/fw-night.hbs`), so the looks
  are part of the page for Google too, and showing it asks nothing of Supabase or Vercel. **The tag has to stay on a published page; it's on
  About.** If it ever comes off, the next change puts it back. The tag holds about 25 looks. Past that, the oldest go to a public file in
  Supabase (`site-assets/frock-watch-older.json`), and "Show more looks" fetches it.
- **The timer** `frock-watch` asks every 15 minutes whether there's something to do: a look whose time has come, a party that's over, a save that
  failed or never arrived. Almost always there isn't, and that costs nothing. The database shows the function its own key (`frock_watch_key` in Supabase's vault), not
  the older service key.
- **"Join the flock" saves emails in Supabase**, table `frock_watch_emails` (Saul, Jan. 1: Ghost's three newsletters are all in use). The theme calls
  the function `frock_watch_join` with Supabase's public key; that can add an address and can't read the list. To see it:
  `select email, signed_up_at from frock_watch_emails where left_at is null order by 2 desc`. **Nothing is emailed to the list by itself.** Before the
  first email: leave out anybody with a `left_at`, and put a way to come off the list in the email.
- **The address** is made the way the horoscopes' are, by two files in Ghost (Settings, Advanced, Labs): `/frock-flock/` in the routes file
  (`template: tag-frock-flock`, `data: tag.frock-flock`), and two lines near the top of the redirects file: the tag's and the old page's addresses,
  page numbers and all, and the looks' old addresses. Start from the file that is live, always.
- **Shared links** show `tbi-frock-flock-share-2.jpg`, set on the tag Frock Flock along with its description (the line under the title) and its
  search title.
- **The note on top of a story** shows only to a reader who came from the Frock Flock page (or one of its old addresses). It is drawn in the browser and never
  saved in the story. No preamble on the story: "This story is part of Frock Flock, a series where..." with a hairline under it.
  The story has its own preamble: "This story was also added to Frock Flock, a series where..." under that preamble, above its
  hairline. The opening already says Frock Flock: nothing. The drop cap stays on the story's first paragraph in every case.
- **"Click here to jump to the fashion"** goes to `#frock-flock` in the story. That works from anywhere:
  `thebolditalic.com/some-story/#frock-flock` opens at the clothes. The spot for each of the 51 is in a list in the theme,
  `partials/tbi/frock-flock.hbs`. A `-` in front of a story's line leaves the jump sentence out of its note: 13 stories are about
  the clothes from start to finish and don't need it (Saul's picks). For a story that isn't listed the script looks for the first paragraph that is mostly about
  clothes. To set the spot by hand, add an HTML card with `<a id="frock-flock"></a>` above it, or a heading that says Frock Flock.
- **Where it lives: start from `ghost/theme-rounds/round127-frock-flock/`, with `tbi-fw.css` and `logo-flock.webp` from `round132-frock-flock-logo-size/`.** The first has every file of the page as it is live, the changes to the five files it shares
  with the rest of the site (`shared-files.diff`), the installer (`install.js`) and `cutover.js`, which changed the tag, the routes, the redirects, the menu
  and the site header code in one go. How it got there:
  - Rounds 105 to 107 (Dec. 31): the tag page, the menu item and the note.
  - Round 117 (`edger-7-round117-frock-watch-page`, Jan. 1, 1:08 p.m.): the page of its own. Round 118 (1:14 p.m.): ten archive stories instead of nine wherever the
    cards stand two to a row, and the line above "Join the flock" as wide as the rest on tablets. Round 120 (1:33 p.m.): the way back to the site, the same as the
    horoscopes' (see "The way back to the site" below).
  - Round 123 (`edger-7-round123-frock-watch-in-supabase`, 8:33 p.m.): the looks come from Supabase. `page.hbs` is back to what it was before round 117. The nine old
    pages are saved whole in `ghost_post_backups` (rows 748 to 756).
  - Round 125 (8:55 p.m.): Saul saw too much white above and below the words on a computer, and headlines "very big for mobile". The photo sets how tall a look is, so it
    went from 480px to 372px wide and the words got a little larger. A look of 300 characters or fewer is set larger still (the class `is-short`, which
    the edge function adds). On phones the headlines are 22px, like the site's own.
  - Rounds 126 (`edger-7-round126-frock-flock`) and 127 (`edger-7-round127-frock-flock-tidy`, about 9:27 p.m.): the new name and the parrots. 127 took the last old files out
    and moved two hanging birds.
  - Round 129 (`edger-7-round129-frock-flock-headlines`, 9:53 p.m.), `tbi-fw.css` alone. Saul: "The headlines are also too big on desktop." Every look's headline is 32px on a
    computer, like the ones on the horoscopes' cards (they were 44px, and 54px on the short looks), 26 to 30px on tablets, and still 22px on phones. "More fancy parties
    coming up" went from 36px to 32px with them. Smaller headlines leave more white around the words, which he had just asked to have less of, so the photo is 344px wide
    instead of 372px. A short look (`is-short`) keeps its larger words and has more room between them.
  - Round 130 (`edger-7-round130-frock-flock-green-footer`, Jan. 2, 12:20 a.m.), `tbi-fw.css` alone, §6. Saul: "could you make the footer element on Frock Watch, the one with quick
    links, the same background color as the green buttons etc on that page". The footer and the "Do Not Sell" strip under it are `--fw-green` (#0B4A39) on this page only.
  - Round 131 (`edger-7-round131-frock-flock-dark-footer`, Jan. 2, 2 a.m.), `tbi-fw.css` alone, §6. Saul on round 130: "Too light. Make it like the one that says also coming up." So the footer
    and the strip are now `--fw-band` (#05211A), the same dark green as "More fancy parties coming up". To test a change to this file, swap the file itself in the test browser; a style tag added to the page loses to it.
  - Round 132 (`edger-7-round132-frock-flock-logo-size`, Jan. 2, 3:35 a.m.), `tbi-fw.css` and `logo-flock.webp`. Saul: the logo "is appearing slightly bigger for me on Chrome Desktop than both
    Horoscopes and the homepage" and "the letter spacing on frock flock is far". The logo is now 340px wide on a computer and 213px on a phone, like every other header's (it was 346 and 232), and
    FROCK FLOCK is in the logo's real lettering with the spacing of SAN FRANCISCO. Any new header on the site should use those two widths.
- **To go back to the plain list of stories, in this order:** point Frock Flock at `/tag/frock-flock/` in Ghost's Navigation and in the menu tools (here
  and for the games site); take its two lines out of the live redirects file and its entry out of the live routes file; put the round 105
  `tag-frock-watch.hbs` back in the theme as `tag-frock-flock.hbs`. **To take the whole section off:** take Frock Flock out of Ghost's Navigation first, then delete the Frock
  Flock line in `default-post.hbs`. The tag can stay. Outside Ghost, take the item out of `SECOND` in `tools/menu.js` and its two lines out of
  `tools/build-la.js`, and rebuild both sites as described under the menu.

## Horoscopes, a section of its own (since 2026-12-31)

- **What it is:** a room inside each city, like Games. Saul approved a mockup that day and had it built. San Francisco's home is
  `/horoscopes/`, Los Angeles's is `/horoscopes/la/` (see "The addresses" below). The homes, the daily horoscopes and the weekly ones share a night-sky
  header with the city's skyline, clouds along the top of the white menu bar, and "San Francisco | Los Angeles" under it, which
  goes to the same kind of page (and the same day) for the other city. On the two
  homes the two-line logo isn't a link. Everywhere else in the section it goes back to that city's home. Both are his. Older astrology stories and both city homepages keep the normal header.
- **The way back to the site (Saul, 2027-01-01, round 119):** the logo never leads to the site's own homepage, so the menu does. On a
  computer "TBI Homepage" stands where About Us is on other pages. The slide-out menu opens with "*The Bold Italic* Homepage", and
  About Us is under it. Los Angeles pages go to `/la/`. Frock Flock has the same (round 120). It isn't in Ghost's Navigation:
  `partials/tbi/menu-item.hbs` hands About Us to `partials/tbi/hz.hbs`, which asks the page's own part file for `nav-about`. **A new section
  with its own part file has to print `nav-about` itself, or About Us is missing from its menu.** `hz-none.hbs` has the plain line, `hz-part.hbs` and
  `fw-part.hbs` the one with the homepage. The item's class can't have `nav-` in it, because `assets/la-header.js` counts those.
- **What's on a home:** today's card, the days that can be read, 12 signs with today's one-liners, a birthday strip, the week's
  column with the planet map and the email box, and the archive. With no daily up (before January 1, or after the last one), the
  week's column takes the big card and the signs, and the row of days and the birthday strip go away by themselves.
- **The addresses (Saul, 2026-12-31, rounds 110 and 111)** are made by two files in Ghost, not by the theme: Settings, Advanced,
  Labs, Routes and Redirects. Four entries in the routes file draw `/horoscopes/` (the tag Astrology with `tag-astrology.hbs`),
  `/horoscopes/la/` (the page `la-astrology` with its template), `/horoscopes/methodology/` and `/horoscopes/la/methodology/`.
  The first two lines under `301:` in the redirects file send `/tag/astrology/` and `/la-astrology/` to the new homes, page
  numbers and all. **To change either file, download the one that is live and edit that.** Uploading an older copy takes the
  horoscopes and the menu link down, or loses some of the redirects file's 10,600 lines. A template has to be in the live theme
  before the routes file can name it. Both files as they were before that evening are in the private storage bucket `assets`,
  folder `theme-backups` (`ghost-routes-before-2026-12-31.yaml`, `ghost-redirects-before-2026-12-31.yaml`).
- **The line about AI** is on every horoscope page, right after "You can become a paid subscriber. Or donate. Or learn more about
  us.", and at the foot of the homes. The words are Saul's. On the site they are in one place, `partials/tbi/hz-ai.hbs`. The
  Monday emails get the same line from the Supabase function `horoscope-daily` (`page.ts`), so change both.
- **The methodology page** (`/horoscopes/methodology/`, and with Los Angeles first at `/horoscopes/la/methodology/`) is where
  that line's "horoscope methodology" goes. Like a day that isn't up yet, its words are in Supabase and the theme draws them
  (`partials/tbi/hz-page.hbs`). How to edit them is in `claude_runbook`, row `horoscopes_section`. It answers as a real page
  because every horoscope links to it, and asks search engines to leave it out. For half an hour it was a page on the events
  site; `/horoscope-methodology` and `/la/horoscope-methodology` forward from there (`vercel.json`).
- **Flipboard and NewsBreak.** Both read `/rss/` (`rss.hbs`; `/feed/` forwards there). The dailies stay out of it, so that two a
  day don't crowd out the stories. Two ways in: the slugs named in that file (January 2, 2027, one round, as a test Saul asked
  for), or the hidden tag `#flipboard` on a daily's post in Ghost, which needs no theme change. Only on his word. The line keeps
  `order="published_at desc"` for a reason: when a filter names slugs and no order is given, Ghost sorts by those slugs and the
  named posts fall off the end of the list. `/rss/sf/`, `/rss/la/` and `/news-sitemap/` never carry a daily. `/tag/horoscopes/rss/`
  is not a horoscope feed: every `/tag/.../rss/` address shows the same list as `/rss/`.
- **Nobody fills it in.** Ghost prints the newest daily and the weekly page; a short script picks the one-liners, the first lines
  and the map out of those stories' own text, so an edit in Ghost shows up here too. Just after midnight, before the day's story is
  up, it reads the day from the same public files as the look-ahead pages. A day that isn't up is a button, never a link.
- **Where it lives:** theme round 108 (`edger-7-round108-horoscopes-section`, built on round 107) and round 109
  (`edger-7-round109-horoscopes-days`: a day that has gone by never shows in the row of days, even if the hourly timer stops),
  round 110 (`edger-7-round110-horoscopes-address`: the new addresses and the line about AI) and round 111
  (`edger-7-round111-horoscopes-methodology`: the methodology page, and the logo's link). Round 119
  (`edger-7-round119-horoscopes-homepage-link`) is the way back to the site. The files it changed are in
  `ghost/theme-rounds/round119-horoscopes-homepage-link/`, so start from those for `hz.hbs`, `hz-part.hbs`, `hz-none.hbs`, `menu-item.hbs` and `tbi-hz.css`.
  `partials/tbi/hz.hbs` decides which pages are in the section, by address, and its notes say what each of the other `hz-*` files
  does. The look is `assets/tbi/tbi-hz.css`, the pictures `assets/tbi/hz/`. Copies are in `ghost/theme-rounds/`: the
  other files as they are now are `round111-*`, and `round108-shared-files.diff`, `round110-changes.diff` and `round111-changes.diff`
  have every line that changed.
- **A sponsor:** in Ghost, Tags, Internal tags, `#horoscopes-sponsor`. Put the sponsor's name in Description and the line "Presented
  by" shows on both homes and on every daily and weekly page. Tag image is the logo, Canonical URL the link. Clear the
  description to take it off. For one city, use `#horoscopes-sponsor-sf` or `#horoscopes-sponsor-la` the same way. Ghost only
  finds a tag that is on something, so the tag sits on the page `/la-astrology/`; leave it there.
- **In Ghost:** the Astrology tag's search title and the page `/la-astrology/` were changed the same day (title "Horoscopes", search
  title "Los Angeles Horoscopes for All 12 Signs - The Bold Italic", no canonical address). Each has a picture for shared links.
- **Los Angeles pages in this section** have no logo link to `/la/` for the site header code to go by, so the theme loads
  `assets/la-header.js` itself there, and `tbi-site.js` §19 knows them by their night sky. `la-header.js` leaves a logo marked
  `hz-logo` alone.
- **Ads:** the homes have none in the page, like the other section pages, because Mediavine's spots go inside a story's text. The
  daily and weekly pages have them as before.
- **To check it:** `node tools/check-horoscopes.mjs` clicks through both cities on a computer and a phone. It blocks both visitor
  counters. Any other test on a live page has to do the same (`claude_runbook`, row `test_browsers`).
- **To undo all of it, in this order:** point Horoscopes back at `/tag/astrology/` in Ghost's Navigation and in the menu tools here
  and for the games site; take the two lines out of the live redirects file and the four entries out of the live routes file;
  activate `edger-7-round107-frock-watch-edits`; give the page `/la-astrology/` its canonical address back
  (`https://www.thebolditalic.com/tag/astrology/`). Zips of rounds 107 and 109 and the art's source files are in the private
  storage bucket `assets`, folder `theme-backups`, and Ghost still has every round installed.
- How the daily and weekly horoscopes themselves work is in `claude_runbook`, rows `daily_horoscopes_plan` and
  `standing_horoscope_page`; this section is in `horoscopes_section`.

## Category pill colors (since 2026-12-26)

`CATEGORY_COLORS` in `index.html` colors the filter row, the pills on each listing and the listing pages. After a change,
rebuild Los Angeles (`node tools/build-la.js`). A category that isn't in the list gets the pale blue of "All". That is how
Family, Free, Gala, LGBTQ+, Outdoor and Theater looked alike until Saul asked for a pastel each. Film still has the pale blue.
The ad store keeps its own copy, so change both: `COLORS` in `store/app.js` and the sample rows in `store/menu.html`, then
`node tools/build-store.js`.

## The holiday page (since 2026-12-22)

- **The link:** https://events.thebolditalic.com/holiday/ (`/holidays/` opens it too). It works like `/art-culture/`, but shows
  only listings with `holiday = true` in `events`. Nothing on the site links to it; Saul hands it out. Its pill shows only
  on that page. To give everyone the pill, drop the `pendingCat === 'holiday'` checks in `index.html`.
- **What's on it:** the 116 listings through January 31, 2027 were picked by hand on 2026-12-22: Christmas, solstice, Kwanzaa,
  New Year's, ice skating, light shows, MLK Day, Lunar New Year and shows on New Year's Eve night. Second copies of the same
  event, "we're closed" notices and parking rules were left off.
- **New listings mark themselves.** The trigger `events_mark_new_holiday` runs `looks_like_holiday_event()` once, when a
  listing first arrives, for dates from November 15 through January 31. It never touches a listing again, so a choice made by
  hand stays through every crawl. To add or drop one: set `holiday` on its row.
- **San Francisco only.** `HOLIDAY_PAGE` in `index.html` is switched off for Los Angeles by `tools/build-la.js`. `la_events` has
  the column to keep the two tables alike. A Los Angeles page would also need the trigger and the column in `la_events_public`.
- Share card: `CATEGORY_OG` and `serveCategoryCard` in `api/og.js`. Like the other category pages, it's kept out of Google.
- Migration: `holiday_page_flag`.

## Event roundups: where they live and how they go up (weekday and weekend since 2027-01-01)

- **Two a week in each city, since 2027-01-01 (Saul).** Monday to Thursday is "What to do in San Francisco this week: January 11 to
  14, 2027." Friday to Sunday is "What to do in San Francisco this weekend: January 8 to 10, 2027." Los Angeles has the same. Before
  that there was one a week, Friday to Thursday in San Francisco and Monday to Sunday in Los Angeles.
- **They live in Supabase, not in Ghost.** Table `roundups` has one row for every weekday and weekend of 2027 in both cities, 208 in
  all. A row holds the story in parts (intro, lead pick, free lists, days, runs), never as a page, so one event can be fixed
  without touching the rest. `stage` is `base` (the old weekly story's picks, sorted into the right days, not finished), `ready`
  (finished, goes out by itself) or `hold` (finished and kept back).
- **They go into Ghost by themselves, about two weeks ahead.** At 12 minutes past every hour the pg_cron job `event-roundups` calls
  the Supabase function `roundups` (source: `supabase/functions/roundups/`). Every finished story that starts in the next 14 days is
  put into Ghost on its schedule: 12:05 a.m. on its first day in San Francisco, 1:05 a.m. in Los Angeles, a few minutes later if
  another story has that minute. So about eight sit in Ghost at a time.
- **Website only.** No email list is ever named, in either city. Saul, 2027-01-01: "scheduled for website publish, not email."
- **Nothing holds them back.** Saul, 2027-01-01: "as though I am a human sitting here and publishing a story, with the intention that
  it reaches as much audience as I can." They are in `/rss/` (the feed Flipboard and NewsBreak read), `/rss/sf/` or `/rss/la/`,
  `/news-sitemap/`, The latest and, in San Francisco, Featured until their last day is over. No canonical to another page, no
  noindex, no tag that a feed leaves out. **Don't copy the daily horoscopes' limits over here.** The hidden tag `#no-byline` is his
  rule from Dec. 29, 2026; it takes the byline off the page and does nothing else.
- **Fix things in the table, not in Ghost.** A change reaches Ghost within the hour, published or not, until the story's last day
  is over. A story that somebody edits in Ghost is left the way they left it, and later changes in the table stop reaching it
  (`last_error` says so). One set back to a draft or deleted in Ghost stays down, and Saul gets one email about it.
- **A listing marked sold out or canceled** (`sold_out`, or `hidden_reason` canceled or postponed) comes out of its story by itself
  within the hour, and the count above the free list follows. The lead pick can't come out that way; Saul gets an email instead.
- **One Friday, not two.** Friday belongs to the weekend story. A second Friday list inside the weekday story was looked at and
  passed over: a Friday has plenty of listings a week or two out and about three by the time it is two months out, so the second
  list would repeat the first or be padded.
- **To look or change something,** in SQL:
  - `select roundups_do('{"action":"status","days":50}'::jsonb);` gives a number. A few seconds later, in a separate call,
    `select roundup_reply(NUMBER)->'body';` has the answer: every story, its stage, what would stop it, its preview link.
  - One blurb: `select roundups_do('{"action":"write","id":9,"picks":[{"slug":"...","text":"..."}]}'::jsonb);`. Take one out with
    `"drop":["slug"]`, put one in with `"add":[{"to":"Saturday","pick":{...}}]`. A change that would stop a finished story is
    refused and nothing is saved.
  - The other actions (check, render, load, sync, upload_image, weekly) are at the top of `index.ts`.
  - What happened lately: `select * from roundup_log order by id desc limit 20;`
- **The settings** are one row in `roundup_settings`: `is_on`, `days_ahead` (14), `times`, `days_early` (`{"weekday":0,"weekend":1}`
  would put the weekend stories up on Thursdays), `low_stock_days` (24: Saul gets an email when a story that close isn't
  finished), `last_day`, `notify`.
- **To stop it:** `update roundup_settings set is_on = false where id = 1;`. What is already in Ghost still publishes; set those to
  draft there if they shouldn't.
- **The old weekly stories** are saved in full in `roundup_weekly`, all 111: text, tags, pictures, dates, email list. The 104 that were
  still to come left Ghost's schedule on 2027-01-01 and are drafts there. Don't publish or delete them without asking Saul.
  The function's `weekly` action can delete them, and only touches one whose saved copy still matches.
- **Who can reach any of this:** the service key only. The four tables and the two SQL helpers are closed to visitors and to signed-in
  accounts.
- **The link posts.** San Francisco's weekend story goes out as a link post on its Friday (`post_queue`, `options.plan` =
  `roundups-2027`, two rows a weekend). When a story goes into Ghost, the function puts its address and words on them: the
  summary line on Facebook, the row's `social` line on the other five. A row with `options.text_note` keeps its own words.
- Migration: `roundups_weekday_weekend` (the four tables and the helper `roundups_do`). The publisher from before, `roundup-publish`,
  isn't used any more and is still there. Its source is in `supabase/functions/roundup-publish/`.

## Weekly roundups: what the site does with an event roundup (Los Angeles since 2026-12-16, San Francisco since 2026-12-20)

- The rules below go by the headline: it starts "What to do" and says "this week." "This weekend" counts, so nothing in this repo
  had to change for the split.
- **It goes up by itself.** Once such a story is published in Ghost,
  it takes box 1 on that city's events page until its last day is over. No tag and nothing to do in the admin. Los Angeles
  takes the stories with the hidden tag `#la`; San Francisco takes the rest. If two are running, the newest one wins.
- Whatever was in slot 1 waits behind it. With a roundup up every day of the week now, it only shows if a week has none.
  Slots 2 and 3 stay as they are.
- It does not take box 1 in two cases: the same story is already in a slot by hand (that arrangement stands), or
  something was put in slot 1 after the roundup was published (that pick stands). So to show something else in box 1
  while a roundup is up, assign it to Slot 1 in the admin. It lasts until the next roundup is published, a Monday or a Friday.
  To let the roundup back in sooner, clear the slot.
- The admin (Events, Featured slots) and the dashboard show the roundup in Slot 1 while it is up by itself, with the
  pick that is waiting behind it. Los Angeles has no slot screen in the admin.
- What it costs: nothing extra. The page already asked Ghost for stories tagged `#featuredevent` on every visit and never
  used the answer (about 130 KB of story text). That request is gone and the roundup lookup, about 1.5 KB, took its
  place. The `#featuredevent` tag still does its job in the admin: it is how a story gets onto the list to assign.
- To switch the going-up off: in `initListPage` in `index.html`, delete the three lines that call `roundupTakesBox1`, and
  run `node tools/build-la.js`. Roundups put in a slot by hand still come down by themselves.
- It comes down by itself when the last day in its headline is over, Pacific time. The picks in the other boxes move left and the page
  fills the last box from editor's picks and listings, like any empty one. No new roundup is needed.
- In Los Angeles it also leaves Featured stories on thebolditalic.com/la and the Featured Articles row on Los Angeles
  stories, and stays under The latest there. Since theme round 46
  (2026-12-21) the San Francisco homepage does the same: a finished roundup leaves Featured stories and stays under
  The latest. Story pages on the San Francisco side are not touched.
- The last day is read from the headline, so nobody sets a date or a tag. The headline has to say "this week" (or "this weekend") or
  start with "What to do", with the dates in it. With "What to do", "this week" and no dates, it gets seven days from when it was put
  in the box.
- Its row stays in `featured_slots` / `la_featured_slots` until something else is put in that box. In the admin (Events,
  Featured slots) and on the dashboard the San Francisco box says when the roundup comes down, and after that says its week
  has ended, so the admin matches what readers see.
- Where the rule lives: the functions marked ROUNDUP RULE in `index.html` (`roundupWeek` down to `END ROUNDUP RULE`:
  `roundupWeek`, `roundupIsOver`, `roundupNow`, `roundupTakesBox1`). `la.html`
  gets them from there when it is built. `assets/roundup-rule.js` is a second copy for `admin.html` and `dashboard.html`,
  kept word for word the same; `node tools/build-la.js` stops if the two differ. The Ghost theme has its own copies for Los
  Angeles: `partials/tbi/edition-home-la.hbs` (round 26 on) and `assets/tbi/tbi-site.js` §12 (round 30 on). San Francisco's copy is in
  `partials/home-blocks/grid-posts-featured.hbs` (round 46 on). A change to the
  rule has to be made in the theme by hand too. The theme only takes roundups down; it does not put them up.
- To switch the coming-down off for San Francisco: delete the line in `fetchFeaturedSlots` in `index.html` that calls `roundupIsOver`,
  add it back for Los Angeles as a swap in `tools/build-la.js`, and run the build.
- **The two pages that always show the current one,** `/what-to-do-in-san-francisco-this-week/` and `/what-to-do-in-los-angeles-this-week/`,
  show whichever list is up, weekday or weekend, and tell Google that the story's own address is the one to list (theme round
  128; it was the other way around for a week). How they work: `claude_runbook`, row `standing_roundup_pages`.
- **Getting a San Francisco roundup onto the homepage** works like any story: the Featured switch on in Ghost, and the tag
  Homepage Story among its tags (never the first one). The function does both. It is first in Featured stories for 24 hours, then
  sits in the mix until its last day. Los Angeles roundups need the hidden tag `#la` instead.
- **Photos in a roundup** belong to their pick. On the page each pick is a white card, and the photo shows inside its own card,
  between the details line and the description. The function puts them there. In a story written in Ghost by hand, put the photo
  right under the details line (the one with the date · time · place); one put somewhere else still ends up in a card: the pick
  its caption names, otherwise the pick right after it (theme round 50, below). To check any roundup:
  `python3 tools/check-roundup-cards.py <its address>` (add `phone` for the phone layout).
- **The listings a roundup links to are kept for good.** See "Listings that stories link to are kept."

## The check on the 15th (since 2026-12-21, rewritten 2027-01-01)

- **What it is:** a scheduled Claude task, "TBI event roundups, check on the 15th", on the 15th of every month at 2:17 p.m.
  Pacific through 2027. Saul, 2027-01-01: "The checks every 15th should continue and revisions can be made to correct errors and changes
  in events as needed, without needing my permission." Each run:
  - goes back over every story that is up or coming up (still on, same date, time, place and price, tickets left) and fixes what
    changed, in the table and on the listing, without asking;
  - looks for new events through the end of the next month, and adds the good ones to the stories and to events.thebolditalic.com;
  - finishes stories (`base` to `ready`) through the 14th of the month after next, so there are about four weeks in hand at the lowest.
- **As of 2027-01-01** everything through Feb. 14, 2027 is finished: 23 stories. From Feb. 15 on the rows hold the picks of the old
  weekly stories, and each one still needs its opening, its lead, a fresh look at the calendar and a check.
- **No browser:** it works through the function described above. It needs the Supabase connector to be usable by scheduled
  tasks without asking each time.
- **To change what it does:** edit the task's instructions in Claude (Scheduled). To stop it: delete the task there. The timer goes
  on publishing what is finished, and Saul gets an email when that is about to run out.
- **When Saul gives a new roundup rule in chat, write it into the task's instructions in the same sitting.** He asked
  for that on 2026-12-22. The task knows only what is written in it; it does not read this file or the chat.
- **Always in:** the galas, openings, performances and parties from "How to party like it's the Met Gala in San
  Francisco" and Saul's other arts coverage, plus a matching Los Angeles list. Both lists are written into the task.
- **It studies the earlier roundups first** (added 2026-12-22 at Saul's word). It may not repeat a lead pick, a photo subject, an
  intro's opening idea or a sentence; a standing weekly event may not run two weeks in a row (must-cover events are
  exempt); a long run already written up gets one new line under "Running all week" or "Last call".
- **A blurb says something its listing doesn't.** Both are on our own sites, one click apart.
- **Every roundup brings in events that were not on the calendar** (since 2026-12-25 at Saul's word).
  Each one becomes a full listing here first: photo, details, and a link straight to the venue or organizer. The task
  names where to look; the ones the calendar misses most are the San Francisco Public Library, KQED Live, DNA Lounge,
  Great American Music Hall, Public Works, the Roxie, YBCA's film series, SF Performances and SF Ballet's programs.
  More than about five weeks out these go in with source name `Manual`, because the crawler does not read that far ahead.
- **Free museum days go in every roundup that has one** (since 2026-12-26 at Saul's word). They are a second free list right after
  "Free this week" or "Free this weekend", and each day is a listing of its own. The heading has to begin
  with "Free this week" (the weekend one does), because that is what the theme looks for when it draws the white box around a
  free list. The list of which museum is free when, for both cities, is written into the task. Closed, so never listed: the Cartoon
  Art Museum. The La Brea Tar Pits museum is shut for construction. The Conservatory of Flowers is shut Jan. 20 to Feb. 4, 2027. The
  Getty Center is open until March 14, 2027, then shut until spring 2028.
- **Left out on purpose** (Saul, 2026-12-26): San Francisco Giants games, any event with no venue or address, any listing
  with no photo. Festivals that had not named a venue are saved but hidden: `select title, date from events where
  hidden_reason = 'removed_by_venue' order by date;`. The run looks them up and shows them once a venue is posted.
- **Pictures:** no portraits of public figures, no close-ups of children, no film stills, cartoon characters or copies of artworks. A
  San Francisco lead picture has to be one Facebook will not flag, because it is the preview of the link post. Pictures are stored in
  Ghost, never linked from Eventbrite, See Tickets, Partiful, Funcheap or Meetup.
- **Where Los Angeles events come from:** the 142 listings added on 2026-12-26 for Jan. 25 to April 18 came mostly from the
  venues' own calendars: the Hammer and the UCLA Film & Television Archive, ALOUD at the Central Library, CAP UCLA, REDCAT,
  LA Phil, the Soraya, the Wallis, Colburn School, Pepperdine, Largo, Lodge Room, the Regent, Teragram Ballroom, Zebulon,
  El Cid and 2220 Arts (all three sell on DICE), Sid the Cat, the Ebell, MOCA, ICA LA, Getty, LA Plaza, Center Theatre
  Group, Akbar and Micky's. The calendar's crawler reads few of these. For LGBTQ+ picks further out, Precinct's repeating
  events are on its own calendar months ahead, and The Abbey posts its weekly nights. longbeachpride.com lists Long Beach
  events and is good for leads. For the April to September batch the best finds were the State of California's Exposition Park
  calendar (expositionpark.ca.gov, which has the museums' galas and festivals a year out but only opens in a real browser,
  so the monthly run cannot read it), the Convention Center, BMO Stadium, Intuit Dome, the Greek, the Wiltern, the Bellwether,
  Blue Note, Boston Court, Akbar's own events page, the Queer Mercado and the LA Frontrunners.
- **The stories from September 2027 on need the most work.** Their picks were chosen before most fall and holiday
  seasons were announced: the symphonies, the operas, the ballets, the big galas, the Union Square tree and ice rink, LA Zoo
  Lights, and nearly every New Year's Eve party. The task carries the list of what to look for and adds each one, with its
  listing, when a date and a venue are posted.
- **Saul's Facebook headline cards** count on certain events staying in the story that is up that day; the task names them. The cards
  link to the weekend story on Fridays and Saturdays and the weekday one on Tuesdays and Wednesdays.
- **To look at a listing page from a script,** use the user agent `facebookexternalhit/1.1`. An ordinary browser gets the
  same blank app page for every address, with no title or picture of its own.
- **Where the fall listings came from (2026-12-26):** 235 in San Francisco and 238 in Los Angeles. Beyond the venues' own
  calendars, Eventbrite's search pages by week were the best source for standing nights that are already on sale a year out
  (their pictures are stored in Ghost, not linked). Pictures of the Broad, the Rose Parade and the Pasadena City College flea
  market are from Wikimedia Commons, credited in the story.

## Listings that stories link to are kept (since 2026-12-21)

- **Why:** the crawler clears a listing out of Supabase 90 days after it ends (one delete at the end of every crawl, on
  `events` and on `la_events`; hand-added listings are passed over since 2026-12-26). After that its page says "Event not found." A story in Ghost stays up for good, so a weekly
  roundup would end up with twenty dead links three months later. Now any listing a published story links to stays.
  Everything else is still cleared at 90 days.
- **It happens by itself.** Every day at 09:20 UTC (1:20 a.m. Pacific in winter) the pg_cron job
  `keep-story-linked-events` calls the Supabase edge function `keep-linked-events`. It reads the stories published in the
  last 400 days from Ghost, finds every link to `events.thebolditalic.com/<listing>/` or `/la/<listing>/`, and sets
  `keep_forever` on that row. `keep_note` says which story. Nobody tags or clicks anything: link a listing in a story and
  the next morning it is kept. It covers every story, not only roundups.
- **The cleanup passes over kept rows.** The triggers `events_skip_cleanup_of_kept` and `la_events_skip_cleanup_of_kept`
  (function `skip_cleanup_of_kept_event`) make a service-key delete skip any row with `keep_forever`. The crawler itself
  was not changed.
- **Deleting a kept listing by hand** still works from the admin page and in SQL. It does not work through
  `/api/update-event`: that route uses the service key, so it answers "Deleted 0". Set `keep_forever` to false first.
- **The admin's delete box warns first (since 2026-12-26).** Before the red button works, `storiesLinkingTo` in
  `admin.html` asks Ghost for every story with the listing's address in it: published, scheduled or draft. If there are
  any, the box names them and the button reads "Delete anyway." It asks through the `ghost-edit` function's read-only
  `admin_get`, which only answers a signed-in admin. If Ghost doesn't answer within nine seconds, it goes by the nightly
  mark instead, which covers published stories only. It never blocks a delete.
- **A scheduled story** is not seen until it is published. It is picked up the next morning, months before anything it
  links to would be cleared.
- **A hidden listing can be kept too.** One hidden as a duplicate still opens from its link, so stories that link to it
  keep working.
- **The log:** `story_link_runs` gets one row per run: stories read, links found, newly kept, and `missing`, the links
  whose listing does not exist (a typo, or a listing cleared before this was built). Rows older than 90 days are dropped.
  To see that it is running: `select * from story_link_runs order by id desc limit 3;`
- **What it adds:** about 63 rows a week with four roundups, roughly 3,300 a year.
- **What it does not do:**
  - It never un-keeps a listing, even if the story is later deleted.
  - A kept page still shows the presenter's own photo and links to the presenter's own page. If those go away, the page
    stays up with the stock picture.
  - A story published more than 400 days ago that gets a new listing link is not read again. Call the function once with
    `{"days": 800}` (or more) to reach it.
- **First run, 2026-12-21:** 122 stories, 94 links, 88 listings kept. Three links were already dead. The two in the June
  story about the Sunset District now go to the SF Symphony's and Broadway Bares SF's own pages. The one in the March
  Superfair story had its link taken off; the sentence around it stayed.
- **2026-12-26:** the one dead link left, in the June 4 story "An Evening with The Bold Italic and SF Symphony," works
  again. Its listing was put back at the same address from the details in the story, as a past, hand-added, sponsored one.
- **To switch it off:** `select cron.unschedule('keep-story-linked-events');` stops new listings being kept. To let the
  cleanup take kept rows again: `alter table public.events disable trigger events_skip_cleanup_of_kept;` and the same on
  `la_events` with `la_events_skip_cleanup_of_kept`. To release one listing:
  `update events set keep_forever = false where slug = '...';`
- Where it lives: migration `keep_story_linked_events` (columns, triggers, the log table and the database function
  `keep_events_linked_from_stories`), and the edge function `keep-linked-events` in Supabase. Neither is in this repo.

## "More tickets & info" links set by hand stay (since 2026-12-21)

- **Why:** the crawler rewrites every listing it knows three times a day, and it was putting an aggregator's link back over
  one that had been fixed by hand.
- **Now a link a person sets is remembered** (`ticket_url_by_hand` on `events` and `la_events`), and the crawler's update
  leaves that one field alone. Everything else on the row still updates.
- **What counts as by hand:** saving in the admin page, plain SQL, and a service-key PATCH (the site's
  `/api/update-event`). The crawler's own writes (service-key POST) never count. A listing entered by hand with a link
  starts out remembered.
- **To hand a link back to the crawler:** clear the link by hand. The next crawl fills it in.
- Where it lives: triggers `events_keep_hand_set_ticket_url` and `la_events_keep_hand_set_ticket_url`, function
  `keep_hand_set_ticket_url`, migration `keep_hand_set_ticket_url`. Not in this repo.
- **To switch it off:** `alter table public.events disable trigger events_keep_hand_set_ticket_url;` and the same on
  `la_events` with `la_events_keep_hand_set_ticket_url`.

## Hand-added listings and the crawler (since 2026-12-26)

- **The rule:** a listing with `source_name = 'Manual'`, in `events` or `la_events`, belongs to whoever added it. The crawler
  doesn't rewrite it, hide it, show it again or clear it 90 days after the event. `Manual` is the whole switch; there is no
  need to set `always_show` as well.
- **No copies:** when another site lists the same event, that version is stored hidden (`hidden_reason = 'duplicate'`,
  `duplicate_of` = ours), so it never shows. It comes back on the next crawl if ours is hidden or deleted. This catches
  titles worded differently and single nights inside a run we list once. "Show" in the admin overrules it.
- **Left up on purpose:** a guided tour of an exhibition, an after-party, a talk, a meetup on the way to a street fair.
- **The other side of it:** if one of these events is canceled, moves or sells out, the page won't know until a person edits it.
- **Why it was needed:** the crawler builds a listing's address from its title and date. A crawled event with the same title
  and date as a hand-added one was written straight over it. About 60 of the hand-added listings could have been hit.
- **Where it lives:** `hand-added.js` in `tbi-content-engine`, with 105 pairs of both kinds in `hand-added.test.js`
  (`npm test` there). The crawler's `/api/health` shows `handAdded` for each city: how many are on the page, and how many
  crawled copies are being kept off it.
- **First crawl with it, 2026-12-26:** 1,405 hand-added listings compared field by field before and after, none changed. Seven
  copies came off the pages.
- **There is a second lock in the database** (migration `keep_hand_added_listings`, function `keep_hand_added_listing`, triggers
  `events_keep_hand_added` and `la_events_keep_hand_added`). If the crawler's code ever goes wrong, its writes to these rows
  are passed over without an error. It knows the crawler by the `x-tbi-writer: crawler` header. If that goes missing, it goes
  by supabase-js on Node with the service key, or a whole-row write (POST) over an existing row. The admin page, SQL,
  `/api/update-event`, the ad store and the story-links job are not affected.
- **If a new server program can't edit a hand-added listing,** that is why: on Node, use plain `fetch` with PATCH, as
  `/api/update-event` does. Each refusal leaves a `keep_hand_added_listing` line in the Postgres log.
- **Checked the same morning,** on both tables. A real crawl wrote 322 rows with no errors and changed no hand-added row. Then
  a test with made-up rows, rolled back: the crawler's edit, overwrite and delete of a hand-added row were all refused, with
  its header and without it. Its writes to its own rows, the admin page, a service-key PATCH, the story-links job and SQL all
  went through.
- **To switch the lock off:** `alter table public.events disable trigger events_keep_hand_added;` and the same on `la_events`
  with `la_events_keep_hand_added`.

## "Event in Richmond" on a San Francisco listing (noted 2026-12-26)

- The label at the top of a listing page comes from `inferCity` in `index.html` (and `la.html`, built from it). It looks
  for a city's name in the venue, address and neighborhood, so anything in the Richmond District came out as
  "EVENT IN RICHMOND".
- For now it is handled on the listing: leave the word "Richmond" out of the neighborhood and address of a San Francisco
  event ("Balboa Village", "Lands End"). Four listings were fixed that way.
- The lasting fix is one line: add `'richmond district'`, `'inner richmond'` and `'outer richmond'` to
  `sfNeighborhoods` in that function, then run `node tools/build-la.js`. Not done yet.

## The Ghost theme that is live (since 2026-12-17)

- **As of 2027-01-02, 3:35 a.m., the live theme is `edger-7-round132-frock-flock-logo-size`.** Rounds 129 to 132 are all the Frock Flock page's: smaller headlines, a dark green footer, and the logo at the size of the other headers'; see "Frock Flock" above. It's built on `edger-7-round128-weekday-weekend-roundups`, the roundups chat's (see the next point). Rounds 126 and 127 are Frock Watch becoming Frock Flock, and the parrots on its header; see the same section. Don't build on anything older, or the old name comes back. Round 125 is that page's spacing and headline sizes, and round 123 its looks moving to Supabase; see the same section. Rounds 121, 122 and 124 are the header themes; see "Header themes" above. Rounds 119 and 120 are "TBI Homepage" in the menu of the horoscopes and of Frock Flock; see "The way back
  to the site" under Horoscopes. Rounds 117 and 118 are the Frock Flock page; see "Frock Flock" above. Rounds 113 to 116 are the list of costs and the list of
  sources on the Private Club Map; see "Map stories" below. Rounds 108 to 112 are the horoscopes
  section; see "Horoscopes, a section of its own" above. Rounds 105 to 107 are Frock Flock's tag page and notes; see "Frock Flock" above. Rounds 101 to 104 are the lighter photos (`claude_runbook`, row `light_photos`). Rounds 84 to 100 are not
  written up here.
- **Round 128** (`edger-7-round128-weekday-weekend-roundups`, 2027-01-01) is for the weekday and weekend event roundups:
  - The two pages that always show the current roundup find weekend stories as well as weekday ones.
  - Those two pages name the address of the story they are showing as the one Google should list.
  - Each dated roundup has the same head tags as any other story. It used to point Google to the standing page for its first seven days.
  - Changed: `page-what-to-do-in-san-francisco-this-week.hbs`, `page-what-to-do-in-los-angeles-this-week.hbs`, and `roundup-head.hbs`,
    `roundup-standing-head.hbs` and `roundup-current-head.hbs` (not used any more) in `partials/tbi/`. All of it is in
    `ghost/theme-rounds/round128-weekday-weekend-roundups/`.
  - **To undo it,** put the old lines in `changes.txt` there back into a copy of the live theme, and the two whole files from round 127. Going back to round 127 would also take off
    the rounds after it. Undone, the two standing pages would no longer find weekend stories.
- **On 2026-12-26, 11 p.m., it was `edger-7-round83-la-sign-up`.** Rounds 82 and 83 are the Los Angeles sign-up; see
  "The Los Angeles email list" above. They changed `assets/tbi/tbi-site.js` (new §19), `partials/tbi/horoscope-signup.hbs`, and
  the list's address in `default-post.hbs` and `page-your-los-angeles-horoscope.hbs`. Use 83, not 82: it fixes two sign-up cases
  82 missed. Round 81 (`edger-7-round81-horoscope-by-email`) is the horoscope email box, written up in `claude_runbook`, row
  `standing_horoscope_page`. Rounds 71, 72 and 74 to 80 are the map stories; see "Map stories" below. Round 73 (`edger-7-round73-horoscope-cards`) came from another chat and is carried in all of the later
  ones. Rounds 66 to 70 are not written up here. Always read the active theme's name in Ghost before building the next round:
  several chats change the theme, sometimes on the same day.
- **Round 65** (`edger-7-round65-second-menu-row`) is round 64
  (`edger-7-round64-horoscope-early-posts`) with the two-row menu; see "The menu: two rows on every page" for how it works.
  - Changed: `partials/navigation.hbs`, `partials/tbi/editions.hbs` and `edition-la.hbs` (two parts added to each), `tag.hbs` (the
    Astrology tag's heading), `assets/tbi/tbi-site.css` (§19) and `assets/tbi/tbi-site.js` (§17, the slide-out menu closes itself).
  - New: `partials/tbi/menu-item.hbs`, `partials/tbi/menu-social.hbs`, `page-la-made-up-charts.hbs`, `page-la-astrology.hbs`.
  - All of it is kept in `ghost/theme-rounds/round65-*`. The 20 design settings were the same before and after.
  - **To undo:** activate round 64, and put Ghost's Navigation list back to: About Us `/about/`, I love SF
    `/tag/i-love-san-francisco/`, Going Out `https://events.thebolditalic.com`, Food & Drink `/tag/food-and-drink/`, LGBTQ+
    `/tag/lgbtq/`, Games `https://games.thebolditalic.com/`, Maps `/tag/maps/`, Get Our Newsletter `/#/portal/signup`. Going back
    a round without doing that puts all ten items in one row.
- **Rounds 52 to 64** are not written up in this file. Rounds 62 to 64, the pages that always show the week's roundup and
  horoscope, are in the Supabase table `claude_runbook` (rows `standing_roundup_pages` and `standing_horoscope_page`).
- **Round 51** (`edger-7-round51-roundup-heading-stars`, 2026-12-22) is round 50 with one rule
  added to the end of `assets/tbi/tbi-site.css`: on a weekly roundup, the theme's four-pointed star (the pink one beside
  the byline, the theme's `.dot`) sits in front of every section heading: "If you only do one thing", "Free this
  week", the day headings, "Running all week", "The rest of the calendar". The lead pick's name and the picks' names
  get none, and no other kind of story is touched. The star is sized from the heading (0.82em), so it shrinks with it
  on phones. To change its size or spacing, edit that one rule; to remove it, delete the rule or activate round 50.
  The rule is kept in `ghost/theme-rounds/round51-roundup-heading-stars.css`. The site draws the star, so nothing about
  it goes in the monthly task's instructions.
- **Round 50** (`edger-7-round50-roundup-photos-bullets`) is round 49 with §14 in
  `assets/tbi/tbi-site.js` rewritten and four rules edited in `assets/tbi/tbi-site.css`:
  - Every pick's photo is inside that pick's card, under the details line, wherever it sits in the editor. In order:
    it is already under a details line; its caption or alt text names a pick; it sits between two picks, and goes with
    the one after it unless its caption plainly talks about the one before; only one pick is next to it. Bookmark
    cards, videos and galleries are not moved. Before this round 19 of the 32 event photos across the 12 roundups sat
    outside their cards.
  - A pick is the lead, or a small heading whose next paragraph is a details line (it has the " · " dots). A small
    heading without one, such as a P.S. or a thank-you note at the foot of a story, is plain text again. Rounds 47 to
    49 drew those as cards, with the first paragraph styled as a details line.
  - All of a pick's paragraphs stay in its card when an ad lands among them. The script runs again the moment anything
    is added to the story; it used to wait for fixed times after the page loaded, which could leave a card in two
    pieces for a few seconds.
  - **Lists everywhere:** bulleted and numbered lists in a story are the size of its paragraphs (they were a size
    smaller: 1.1rem against 1.2rem). On phones they take the paragraphs' 1.18rem and line spacing, and the bullet dot
    sits 2px lower to match. The What It's Like facts card keeps its own list type; its nine elements measured the
    same before and after, on desktop and phone. A list inside a roundup card is set like any other list.
  To undo: activate round 49. This round's files are `ghost/theme-rounds/round50-*`. `tools/ghost-theme-round.js` is
  how a round is installed in a signed-in Ghost admin tab (it was rewritten from memory for each round before; use the
  file). `tools/check-roundup-cards.py` checks the cards on any roundup.
- **Round 49** (`edger-7-round49-roundup-one-card`) is round 48 with §14 in
  `assets/tbi/tbi-site.js` rewritten again and a few rules added to the end of §17 in `assets/tbi/tbi-site.css`:
  - "If you only do one thing" and "Free this week" are plain headings above their cards, like the day headings. The
    script adds the first one as its own heading and leaves the pick's name as the card's title.
  - Every card is one container. The pieces of a pick are kept next to each other on the page, so a card can no longer
    come out as two overlapping boxes when the block at the top of the story or the game banner sat between them.
  - Any pick's card takes its photo when the photo comes right after the details line, and the description after it.
    A photo that comes after a pick's description is left between cards (round 50 changed this).
  To undo: activate round 48, 47, or 46 (no cards). What each round added is in `ghost/theme-rounds/`.
- **Round 48** (`edger-7-round48-roundup-lead-photo`) is round 47 with §14 in
  `assets/tbi/tbi-site.js` rewritten and a few rules added to the end of §17 in `assets/tbi/tbi-site.css`. A card now
  holds everything that belongs to its heading: the lead pick's card has its details line, its photo and its whole
  description, and the "Free this week" card has its photo and list. If the game banner or an ad lands in the middle of
  a pick, the rest of that pick is moved up to its heading so the banner or ad follows the card. The script runs again
  a few times after the page loads because the banner and ads arrive late. To undo: activate round 47, or round 46 for
  no cards at all. What rounds 47 and 48 added is in `ghost/theme-rounds/`.
- **Round 47** (`edger-7-round47-roundup-cards`) is round 46 with text added to the
  end of two files, `assets/tbi/tbi-site.css` (§17) and `assets/tbi/tbi-site.js` (§14): on a weekly roundup the lead
  pick, the "Free this week" list and every other pick are drawn as white, round-cornered cards, in the look of the What
  It's Like card. The script only adds classes and two labels; it moves nothing, so ads land where they did before, and a
  roundup is still plain headings and paragraphs in the editor. What was added is kept in `ghost/theme-rounds/`.
  Round 48 closed the gap where a photo before the "Free this week" list left the list outside the card.
  To undo: activate round 46 again in Ghost. The 20 design settings were the same before and after.
  The Supabase edge function `theme-round` was an attempt to build rounds without a browser. Ghost does not let an API
  key read themes, so it cannot work and can be deleted; rounds are still built in a signed-in Ghost admin tab.
- **Round 46** (`edger-7-round46-sf-roundup-ends`): Rounds 31 to 45 are not written up in this
  file; the notes below start at round 30 and are kept for what they explain. Round 46 is round 45
  (`edger-7-round45-what-its-like-card-lines-tighter`) with one file changed,
  `partials/home-blocks/grid-posts-featured.hbs`: the script that arranges Featured stories on the San Francisco homepage
  now leaves out a weekly roundup whose week is over. It reads the last day from the headline, with `roundupIsOver`
  copied word for word from the Los Angeles partial. The roundup stays under The latest. To undo: activate round 45 again
  in Ghost. The 20 design settings were the same before and after.
- The active theme in Ghost is **`edger-7-round30-la-featured-articles`**. It is round 29 with one file changed,
  `assets/tbi/tbi-site.js`, which gained §12 at its end:
  - **On a Los Angeles story, the Featured Articles row shows Los Angeles stories.** The theme draws that row from the
    newest posts marked "featured" in Ghost, which are San Francisco stories. On a story with the hidden tag `#la`, §12
    asks Ghost for the newest Los Angeles stories and puts them in the same four cards: not the story being read, not one
    without a picture, and not a weekly roundup whose week is over. The cards stay out of sight until that's done (two
    seconds at most). If Ghost can't be reached the row shows as the theme drew it. San Francisco stories are untouched.
  - It is done in the script, not in the template that draws the row (`partials/single/bottom-articles.hbs`). The same
    result could be had there by giving Los Angeles stories their own `{{#get "posts" filter="tag:hash-la"}}`; whoever
    next has the theme open on a computer can move it and delete §12.
  - To undo round 30: activate round 29 again in Ghost.
- **Round 29** (`edger-7-round29-footer-on-stories`) is round 28 (`edger-7-round28-copyright-footer`) with one file
  changed, `assets/tbi/tbi-site.css`:
  - **Story pages show the footer** (logo, Quick Links, newsletter box) under Featured Articles, the same one as every other
    page, with the Los Angeles logo and links on Los Angeles stories. They used to end without one: a rule that hides the
    sidebar on stories also hid the footer's contents. That rule now leaves the footer alone.
  - The dark footer rules (§9) apply to every page, and the Quick Links rules for phones and tablets moved in beside them
    from the site header code injection.
  - The copyright line that sat alone at the end of each story is hidden; the footer carries its own. Its element
    (class `tbi-copyright-post`, in the footer template) can come out at the next build.
  - Stories still have no back-to-top arrow. One rule at the end of §9 keeps it off; delete the rule to show it.
- Rounds 27 (`edger-7-round27-rss-excerpts`) and 28 came after 26b, and this one carries both.
- **Still carried from round 26b:** in `partials/subscribe-form.hbs` the hidden error line no longer holds the theme maker's
  leftover placeholder text. The line is an empty `<p class="error-detail" data-members-error></p>`, and Ghost still fills it
  with the real message when a signup fails.
- **Building the next round:** start from a fresh download of the live theme. A round built from an older copy undoes
  whatever came after that copy.
- **To undo round 29:** activate round 28 again in Ghost, and put the block in
  `ghost/old/site-header-quick-links-2026-12-17.html` back into the site header code injection (round 28 counted on it for
  Quick Links on phones and tablets). All 20 design settings match the theme's own defaults, so switching between rounds
  changes none of them.
- The footer on the events and games sites is a copy of this one. See "The footer on pages outside the main site": a
  redesign of the footer here has to be repeated there.

## Map stories (since 2026-12-26)

- **What it does.** On any story tagged Maps that has a map card, the theme redraws the map in the site's look (numbered
  pins, filters, a card that slides up) and turns the write-ups into white cards like the weekly roundups. Nothing in the
  Ghost editor changes. How it works, what a new map needs and the rules for ads are written at the top of
  `assets/tbi/tbi-map.js`, kept here as `ghost/theme-rounds/round115-tbi-map.js` and `.css`.
- **The rounds.** 71 (`map-stories`) added `tbi-map.js`, `tbi-map.css`, `partials/tbi/map-head.hbs` and two lines in
  `default.hbs`. After that only the two map files changed: 72 (`map-lists`) made "In brief" lists into cards with "See more
  details" and put a G on Directions, because those links open Google Maps. 74 (`photo-pills`) put photo captions in a small
  white pill on the lower part of the photo; on phones, stories with more than 15 photos or 40 places show small photos, and a
  "Photo credit" pill opens the caption. 75 (`map-directions`) lets a place say where Directions should go when that isn't the
  pin, such as a trailhead. 76 (`map-note`) fixed a mistake from round 74: on phones the note under the map sat on top of the
  "Jump to" row, because the new pill used a class name the note already had. 77 (`map-areas`) lets a map shade areas, such as
  zip codes or neighborhoods: each pin can own a shape, colored like the pin, and tapping the shape opens its card. It is what
  a neighborhood map should use. Maps without shapes draw exactly as they did in round 76 (compared on all 26, phone and computer).
  78 (`map-backdrop`) lets a map shade one area behind the pins with its own line in the key, such as what burned in 1906, holes
  included; and lets it open without places that are far away (`far`), which stay on the map for anyone who scrolls. 79
  (`map-routes`) draws a route for a pin, such as a trail: tapping it zooms to the whole route, and closing the card goes back.
  80 (`map-every-pin`) took out the "4 spots" labels, which Saul found hard to use: when a map opened on a phone, they hid 1,163
  of the 1,403 places. Now every place has its own pin at every zoom. A pin shows its number where there's room. Where places
  crowd, some are small dots in the same color, and they turn into numbers as you zoom in; the note under the map says so.
  Pins that would overlap move apart by a few pixels, and a tapped one goes back to its exact spot. With a mouse, pointing at a
  pin shows its name. The + button heads for the places instead of the middle of the map, the - button ends on the whole map,
  and closing a card puts the map back if opening it had moved it. Don't bring back labels that count places.
  113 to 116 (`map-in-brief`, `map-sources`, 2027-01-01) are Saul's lists for the Private Club Map, and work on any map: see the next two points.
- **What it costs to get in, on the card and in a list** (Saul, Jan. 1, 2027). In Ghost, type a bold line of its own right under a place's
  address: "What it costs to get in: $150 a year ($80 if you're a student)". The theme sets it under the address in the same letters, in bold.
  Once five places have one, "In Brief" (the star and a modest subhed, outside the box) and a white box appear right under the map, with every
  place and its cost in the order of the story, and each name goes to its entry. The "Jump to" row goes away on those stories. The box
  reads those lines, so change a price in the entry and the list follows. Anything in brackets at the end goes under the price in small
  type. Say what the price rests on when it isn't the club's own ("based on a 2017 report"), and "Unknown" when nobody knows.
  **No ad between the map and the list, or inside the list.** The house game and the first ad come beneath the list. That holds because
  the list sits inside the map's own piece of the story (`#tbi-map`); don't move it out.
- **Say where a price came from, once** (Saul, Jan. 1, 2027). If the write-up already says where ("what SFist reported in 2016"), link those
  words and add nothing else. If it doesn't, end the entry with a line that says "Where we found club fees:" and a bulleted list of links.
  The theme sets that line and list in small type at the bottom of the card, above the buttons, whenever a line opens with "Where we found"
  and ends in a colon (round 116). Links to news sites get nofollow. Ghost's editor can't add that by hand, but it keeps it:
  set `"rel": "nofollow"` on the link through the Admin API, or let `kit.py` do it.
- **Otherwise, name competing publications and don't link to them** (Saul, Jan. 1, 2027: "I don't mind that we cite competing publications but I
  don't want to hyperlink them"). Write "according to the San Francisco Standard" with no link. ProPublica is fine to link, and so are a place's
  own site, government pages and our own stories. `kit.py`'s check flags them. All 111 maps waiting in Ghost were cleared that day.
- **After any change to the map files,** run `tools/map-story/check.js` on every map story, phone and computer, on the live
  site. It also makes sure every place has a pin that can be tapped, and that the + button never leaves the map empty. Round 74 went out without that, and the note was wrong on phones for a little over an hour.
- **To undo only the maps:** take the two map lines out of `default.hbs` in the newest theme. Going back to round 70 would also
  undo round 73.
- **Making a new map.** The steps are at the top of `tools/map-story/kit.py`. In short: the story is written as data, `kit.py`
  turns it into a Ghost draft with a photo and a linked credit for every place, and `story.js` saves it from a signed-in Ghost
  tab. It only ever saves drafts. Saul reads them and publishes them himself.
  - The other tools in that folder: `photos.py` (Flickr and Wikimedia photos we may use, also by place on the map), `sources.py`
    (pin coordinates from the city's address file, and addresses of Wikimedia pictures), `shapes.py` (outlines for a map of
    areas), `trails.py` (routes with miles and climbing), `routes-check.js` (taps a route and looks), `check.js` (looks at a draft or at every live map), `draftcheck.js` (one draft, phone and computer), `cards.js` and `cards.py` (a picture of every card on one sheet), and `business/` (maps whose photos come from the businesses).
  - Flickr, data.sf.gov, the Census (TIGERweb, Census Reporter), OpenStreetMap (overpass.kumi.systems) and ProPublica's Nonprofit
    Explorer all answer from Claude's workspace. Wikimedia and Wikipedia usually don't; ask them from a tab in Saul's Chrome.
- **Photos.** Every place gets one, or it comes off the map. Three kinds are fine:
  - TBI's own, and free ones: CC BY, CC BY-SA, CC0, public domain or "no known restrictions". Never NonCommercial or
    NoDerivatives. The credit reads "Photo: Name/CC BY 2.0", linked to the photo and to its license.
  - Since 2026-12-26, photos from a business's own website or Instagram. Saul said to use them in drafts and that **he asks
    permission before anything goes live**. The credit reads "Photo: Business", linked to where it came from. Those drafts carry
    the internal tag `#photo-permission`. Whom to ask, how to reach them and what they said is in the "2027 map ideas" sheet: the
    "Photo permissions, SF" tab (533 owners) and the "Photo permissions, LA" tab (519). If somebody says no, or doesn't answer, swap the photo or drop the place before it runs.
  - Never from Google, Yelp, a delivery app, a stock agency or a news site, and never a picture with a photographer's name on it.
  How to collect and check them: `tools/map-story/business/README.md` and `tools/map-story/gather/README.md`, each with a list of
  fake "official" sites to skip.
- **Saul's rules for the 2027 maps** (2026-12-26). Eight a month, four San Francisco and four Los Angeles. A new post each time:
  where TBI already ran something close, the old story gets one line pointing to the new one when it publishes. Maps of a whole
  neighborhood say up front that they aren't everything. Settle every doubt before a draft is saved: look it up, reword the line so
  it stays true, or drop the place. He doesn't want a list of things to check (2026-12-27). No generic public restroom map; he is planning a sequel to "The best
  places to poop in San Francisco". Pizza is held for his own series. The list of ideas, with his marks, is a Claude sheet
  called "2027 map ideas".
- **Parking ticket map: how to run it again.** City data `ab4h-6ztd` (tickets), a full year, tickets with a fine only, city
  garages and lots left out, grouped by street and hundred block. The first run covers Dec. 1, 2025, to Nov. 30, 2026:
  1,257,536 tickets, $139.6 million. "PK STANDS" means parking in a taxi or shuttle stand; `hnxa-ebrb` lists the tech shuttle
  stops and their hours, and that is how the weekday morning tickets on Castro, 24th and Gough were explained. (The citywide
  totals include garages and lots; the ranking of blocks doesn't.)
- **Private clubs map: where the money figures come from.** The tax figures are line 10a (initiation fees and capital contributions)
  of each club's public tax return, from ProPublica's Nonprofit Explorer. **Never call it "door money" (Saul, Jan. 1, 2027):** the IRS has
  clubs lump initiation fees, money from people who are already members and one-off income into that line, so it isn't what it costs to get
  in, and it can miss money (The Family charges $27,500 and reports zero). Use the form's own words, and never work out a price from it.
  Every price, tax figure and fact, with its source: the "Private Club Map sources" Sheet (https://claude.ai/artifact/7idy8kYKkQHDVxemmDgE9p). **Read the club's page there, not ProPublica's API: on Jan. 1,
  2027, the API was at least a year behind the page for all 19 clubs.** The page won't answer the workspace, so open it in a tab in Saul's Chrome.
  Total on the newest returns: $20,933,537 from 15 clubs, $9,454,569 of it at the Olympic Club.
  Costs were checked on Jan. 1, 2027, on the clubs' own sites, except: Bohemian (SFist, 2016), Villa Taverna (Chronicle, December 2017), the Battery
  (The Real Deal, June 2024), Shack15 (SF Standard, June 2024), Amador (SF Standard, February 2026), the University Club (its own 2018 rate sheet, still on
  its old website) and three that turned up in job listings for a general manager: The Family (August 2026, gsiexecutivesearch.com), the
  Metropolitan Club (August 2024, same place) and the California Tennis Club (December 2023). Recruiters' listings are the best place to look for
  the ones marked Unknown. South End Rowing Club is closed to new names and plans a lottery in 2028. Dolphin Club prices change every January.
  The story runs most to least expensive (Saul, Jan. 1, 2027), by the first year: the fee to get in plus 12 months of dues, and the highest
  price where it goes by age. Price ranges are the section heads and the map's filters, and the unknowns come last, in order of that line 10a figure. When a
  price changes, move the club if its place changes. The older order, by kind of club, is in the story's history in Ghost.
- **Steepest streets map: how to run it again.** `tools/map-story/steepest.py` measures every block from the government's 2023
  laser survey and prints the ranking. It gives 22nd and Filbert the city's own 31.5 percent.
- **Zip codes map: how to run it again.** Median household income is Census table B19013 by zip code (this run: the 2020 to 2024
  survey, by way of censusreporter.org). The average tax return is total income divided by returns, from the IRS zip code file
  (this run: 2023). Both come out once a year. 94104 has too few people for a median, and 94188 is only a post office.
- **1906 map: where the red comes from.** The burned area is the city's own outline, data.sf.gov `ff3a-iqhv`, traced from a 1906
  map by R.J. Waters & Co. It can be off by a building or two, and the note under the map says so.
- **Hiking map: where the numbers come from.** `tools/map-story/trails.py`: trails from OpenStreetMap, climbing from the same laser
  survey as the steepest streets. The county line on the Golden Gate Bridge is the Census Bureau's; it sits at the north tower.
  Sunset Dunes stayed a park after Proposition G lost on Nov. 3, 2026.
- **Byline.** New map stories run under The Bold Italic (author `the-bold-italic`), not Saul's name, even though he reads every one
  (his call, 2026-12-26). First person is still fine: "we", or "I" as in "Every Waterfall I Could Find". They end
  with the house note only, without the "Saul Sugarman is editor-in-chief" line that his own stories carry.
- **Headlines.** Saul took ", Measured by Laser" off the steepest streets headline (2026-12-26). How a map was measured goes in the
  story, not the headline.
- **One headline, no second title for Google** (Saul, Jan. 1, 2027: "change the headline so it's 1:1 what I see on Ghost and what it
  appears on Google"). 95 of the 107 scheduled maps had a different meta title in Ghost, which Google, the browser tab and share cards
  showed instead of his headline. All of them were cleared that day, and `kit.py` no longer writes one. Leave Ghost's meta title, X and
  Facebook titles empty on maps, so that a headline he edits changes everywhere. The old second titles are saved in Supabase
  (`claude_runbook`, topic `maps_second_titles_saved`).
- **Drafts waiting for Saul, the second 20** (2026-12-26, all in Ghost under The Bold Italic's byline, none published, business
  photos in all of them): Burgers, Tacos, Croissants, Cake, Sourdough, Diners, Vegan, Japantown, Oldest Restaurants, Rooftops,
  Late-Night Food, Where to Eat Alone, Saunas, Where to Learn to Make Something, Bookstores, Tiled Staircases, Inside SFO, Treasure
  Island, Hot Springs and the Bay to Breakers Survival Map. The Plan column of the sheet links to each one.
- **Check these again right before they run.** Everything was checked in December 2026.
  - *Bay to Breakers* (May): the race is Sunday, May 16, 2027, but the stops, street times and trains are from the 2026 race. Redo
    them when the 2027 runner's guide comes out.
  - *Inside SFO* (May): the airport turns 100 on May 7, 2027. The lowrider bikes in the main hall come down July 11, 2027.
  - *Sourdough* (November): The Mill burned on June 29, 2026, and Josey Baker was baking at Saltwater Bakeshop, 1309 Howard. See
    whether he's back on Divisadero. Tartine's price is from August 2026.
  - *Cake* (June): Yvonne's Southern Sweets said she was away until Feb. 1, 2027.
  - *Hot springs* (December): Esalen's public night hours were closed, and Highway 1 comes and goes. Orr isn't on the map, because in
    2015 it asked TBI not to write about it.
  - *Treasure Island* (July): the last ferry was 8 p.m. on weekdays and 8:30 on weekends.
  - *Late-night* (February), *Burgers*, *Croissants* and *Saunas*: hours and prices.
- **Drafts waiting for Saul, the first 20 for Los Angeles** (2026-12-27, all in Ghost under The Bold Italic's byline, none
  published): Speakeasies, Dinner for Under $50, Vegan, $20 Smoothies, Korean Spas, the Super Bowl Map of Inglewood, First Dates,
  Strip Malls, Soul Food, Restaurants You've Seen on Screen, Jewish Delis, Flea Markets, Revival Theaters, Where to Watch Fish Have
  Sex, Burritos, Bookstores, Richest Zip Codes, Old-School Burger Stands, Chopped Salads and Tiny Museums. The Plan column of the
  sheet's Los Angeles tab links to each one. Grunion and Zip Codes use only free photos, so nobody needs to be asked for those two.
- **Los Angeles drafts carry** the tags `Los Angeles` (first), `#la` and `Maps`, and never "Homepage Story", so they stay off the
  San Francisco front page. How to find and check places there: `tools/map-story/la/README.md`.
- **Check the Los Angeles ones again right before they run.** Everything was checked in December 2026.
  - *Grunion* (April): the 2027 nights and times were worked out from the federal tide tables, the way the state does it (the same
    method gives the state's own 2026 list, night for night). The state posts its 2027 list on wildlife.ca.gov around March, so
    compare. The guided nights and their prices are from 2026.
  - *Smoothies* (January): Erewhon changes its celebrity smoothie every few weeks, and Lizzo's was the December one.
  - *Dinner* (January): the totals are menu prices plus sales tax plus a 20% tip. Tax was 10.25% in Los Angeles, 11.25% in Santa
    Monica, 11% in Glendale and Burbank and 10.75% in Inglewood, from cdtfa.ca.gov. If a price moves, redo the total.
  - *Super Bowl* (February): the game is Sunday, Feb. 14, 2027. Call for that weekend's hours.
  - *Revival theaters* (March) and *Flea markets* (March): calendars, prices and which Sunday.
  - *Zip codes* (April): incomes are the Census survey for 2020 to 2024, taxes are the IRS file for 2023, lunch prices are from
    restaurants' own sites in December 2026. The survey ended before the January 2025 fires, and the story says so.
  - *Bookstores* (April): Vroman's and Book Soup changed hands in September 2026.
  - *Soul food* (February): Roscoe's had closed all six of its restaurants on Dec. 5, 2026. See whether that has changed.
  - *Speakeasies*, *Spas*, *Chopped Salads* and the rest: hours and prices.
- **Drafts waiting for Saul, the 40 of December 27, 2026** (all in Ghost under The Bold Italic's byline, none published). The Plan
  column of the sheet links to each one.
  - San Francisco: What the Rest of San Francisco Thinks of Your Neighborhood, Happy Hour, Eating With Kids, Queer Bars Open and
    Gone, Microclimates, Black-Owned, Dessert, Outside Lands Outside the Gates, Naps, TV Shows, Vintage and Thrift, Fabric, Dive
    Bars, Dead Movie Palaces, Victorians, the Witch Map, Where to Hide From the Blue Angels, Costumes, Pie and Lost Department Stores.
  - Los Angeles: Jacarandas, Queer Los Angeles, Gay Bars, Hollywood Bowl Picnics, Rooftops, Shaved Ice, Campgrounds, Ice Cream,
    Drive-Thrus, Fan Bars, Eat the D Line, the Fashion District, Bagels, Late-Night Food, Graves, Thai Town, Noir, Oldest
    Restaurants, Private Clubs and Tamales.
  - Nobody has to be asked for the photos in eight of them: Neighborhoods, Microclimates, TV Shows, Department Stores, Jacarandas,
    Campgrounds, Graves and Noir.
- **Check these again right before they run.** Everything was checked in December 2026.
  - *Happy hour* (May): every deal says "Checked December 2026". Look at each bar's own page and change the date.
  - *Black-owned* (June): the African American Art & Culture Complex is at 1426 Fillmore until about mid-2028.
  - *Movie palaces* (October): two of the empty ones have apartment plans in front of the city.
  - *Department stores* (December): what's in the empty buildings downtown.
  - *D Line* (September): the map says Beverly Drive and Century City are due in 2027. See if they've opened.
  - *Fan bars* (September): which bar each club uses this season.
  - *Late-night food*, *Rooftops*, *Bagels* and *Ice cream*: hours.
  - *Oldest restaurants* (November): Cole's and the Original Pantry had both just reopened, and the name of the Saugus Cafe was in dispute.
  - *Tamales* (December): it gives the 2026 cutoffs for Christmas orders. Swap in the new ones around Dec. 1.
- **Jacaranda map: where the counts come from.** Each city's own street tree list: Los Angeles (15,388 jacarandas, last updated in 2020),
  Beverly Hills (1,342) and Pasadena (1,639). `tools/map-story/gather/jacaranda/` finds the blocks with the most. Every photo is free.
- **Los Angeles private clubs map:** same method as the San Francisco one. Same wording rule, too: its tax figures are line 10a of the club's tax return on
  ProPublica, and each figure links to the return it came from.
- **Three little tiled staircases** (Quesada Gardens, Unity Plaza and Bella Vista Way) have no photo we can use, so they're only mentioned
  at the end of the tiled staircases story.
- **Drafts waiting for Saul, the last 21** (2026-12-27, all in Ghost under The Bold Italic's byline, none published). That's every idea
  he marked Keep: 57 for San Francisco and 53 for Los Angeles. The Plan column of the sheet links to each one.
  - San Francisco: Dutch Crunch, Food Trucks, Air Conditioning, Sunny Patios, Día de los Muertos, Christmas Lights, Tamales and Gifts.
    The air conditioning map and the patio map can go into the stories we already have instead of running as new ones.
  - Los Angeles: Waterfalls, Secret Stairs, Drag, Outdoor Movies, Bacon-Wrapped Hot Dogs, LA Punk at 50, Night Markets, Murals,
    Restaurants Los Angeles Still Mourns, Pho, Christmas Lights, Open on Christmas Day and Snow.
  - Where there was no free photo of the spot itself, a close one stands in and its caption says so ("The general idea", "Another set, over in Echo Park").
- **Sponsored pins on the gift map** (Saul's idea: up to five, sold separately, in their own color). In the draft, open the map's HTML card.
  Add `["s", "Sponsored", "#8A3FA0"]` to `"cats"`, and one line per sponsor to `"spots"`, in the same shape as the others but starting
  with `"s"`. Then add a heading, "From our sponsors", above "If you only have an afternoon" at the end, and under it a write-up for each: its name as a
  smaller heading, spelled exactly as in the card, then the details line, a photo and the text. The theme does the rest. Say "Sponsored"
  on every one of them.
- **Check these again right before they run.** Everything was checked in December 2026.
  - *Dutch crunch* (March): hours, and that Roxie Food Center, Freddie's and the Boys' Deli still bake or buy the roll. Shops run out.
  - *LA waterfalls* (March): look at the Angeles National Forest alerts first. The Eaton Fire closure runs through Dec. 31, 2027. Millard was
    open on foot only, from the gate on Chaney Trail, and Mt. Baldy closes its high trails in snow.
  - *Drag* and *Outdoor movies* (June), *Night markets* (August): nights and times change every season. The outdoor movie dates are from
    summer 2026, and the 2027 calendars come out in spring.
  - *Food trucks* (August): stops come from the city's permits, which renew in mid-November, and from each truck's own page.
  - *LA Punk at 50* (August): the anniversary is Aug. 18, 2027. Oki-Dog on Fairfax closed in August 2024; Oki's Dog on Pico is open.
  - *Air conditioning* (September): the city's list of cooling libraries, and museum closing days (SFMOMA is closed Wednesday, the Asian Art
    Museum Tuesday and Wednesday).
  - *Patios* (September): sun times were worked out for mid-September from the height of the buildings (`tools/map-story/gather/sun/`).
  - *Murals* (September): paint fades and walls get sold. Each wall was checked in December 2026.
  - *Día de los Muertos* (November): Nov. 2, 2027, is a Tuesday. The organizers confirm the route each October.
  - *Mourned restaurants* (November): what's in each space now. The Original Pantry and Cole's reopened in November 2026. Taix's sign says
    "See you 2029."
  - *San Francisco Christmas lights* (December): which houses are lit, the Union Square rink's dates and prices ($22 and $17, Nov. 4 to
    Jan. 18 in the 2026 season), ZooLights and Lightscape (both through Jan. 3).
  - *Los Angeles Christmas lights* (December): all dates are from the 2026 season. The Marina del Rey boat parade is the second Saturday,
    Dec. 11, 2027. Astra Lumina has left Los Angeles, and the Balian house has been dark since the late 2010s.
  - *Tamales* and *Gifts* (December): order cutoffs, prices and holiday hours.
  - *Open on Christmas Day* and *Snow* (December): Christmas hours are from 2026, and the rinks and snow parks change dates every year.
- **Drafts waiting for Saul, the first nine** (2026-12-26, all in Ghost under The Bold Italic's byline, none published): "The Parking Ticket Map of San
  Francisco", "Every Waterfall I Could Find Near San Francisco", "Every Private Club I Could Find in San Francisco, and What It
  Costs to Get In", "The Steepest Streets in San Francisco", "A Map of San Francisco's Richest Zip Codes", "Where to Get Dumped in San Francisco", "What Survived 1906: A Map of the San Francisco That Didn't Burn", "28 Hikes You
  Can Take Without Leaving San Francisco" and "The Women Who Built San Francisco".
  The idea sheet links to each one. When one publishes, add a line to the older story it follows (named in the sheet's last column).
- **Pins corrected 2026-12-26**, from the city's address list (`3mea-di5p`): ramen 37, ice cream 83, store cats 16, where famous
  people eat 9, where celebrities drink 7, where to get stoned 5. The places and their new spots are in `ghost/map-pins/`. The
  ramen story also got seven neighborhood headings. Each story's version from before is in its Ghost revision history.
- **Two closed places came off the live ramen map** (2026-12-27, with Saul's yes). The city's business registry ended Rural Ramen Bar
  (1059 Powell) on June 17, 2026; the same owner runs Ruay Mitr there now. It ended Kui Shin Bo's Lombard location (1424 Lombard) on
  June 30, 2026, and JJ's Diner registered there in August. The Japantown Kui Shin Bo is still open, and still on the map. Both
  write-ups are saved in full in `ghost/map-pins/2026-12-27-ramen-closed.json`, so they can go back in.
- **Is a San Francisco place still open?** The city's business registry answers by address: data.sfgov.org `g8m3-pdis`, where
  `location_end_date` is the day it left.
- **Old maps a 2027 map would replace:** the 2015 pho list, the 2015 grilling-in-parks map and the 2014 Los Angeles speakeasy
  list still bring clicks from Google. Redo them at the same address, or redirect the old address to the new one, so the two
  versions don't compete.
- **Installing a theme round that changes other files:** `tools/ghost-theme-round-any-file.js`. It refuses to upload if another
  chat has changed the files it was tested with.

## The Social Audit page (since 2026-12-19)

- **Where:** admin.thebolditalic.com/audit (`audit.html`, routed in `vercel.json`). It's the first tab under Content
  Creation, ahead of News Desk and Astrology, and the Content Creation link in the top menu of every admin page opens it.
- **What it shows:** the ten most-liked posts for every social service in every year, yearly totals, a count of themes
  by era, and the proposed verticals. The verticals and their examples are plain words in `audit.html`; edit them there.
- **Vertical pages (since 2026-12-19):** each vertical card opens `admin.thebolditalic.com/audit/<name>`
  (`institutions`, `culture-desk`, `queer-sf`, `case-for-sf`, `postcards`, `eat-and-drink`, `so-sf`, `get-out`). All eight
  are sections of one file, `audit-vertical.html`, routed by `/audit/:vertical` in `vercel.json`. Each has what made the
  posts work, what to post on each service, example posts and story ideas; those are plain words in that file, with
  numbers worked out on 2026-12-19. The "What actually worked" table at the bottom is live, from the view
  `social_audit_vertical_top` (top eight posts per theme and service, matched by caption keywords in the
  `vertical` column of `social_audit_posts`). To rename, merge or drop a vertical, change its section in
  `audit-vertical.html` and its card in `audit.html` together.
- **Where the numbers live:** Supabase table `social_audit_posts` (one row per post, every service), read through the
  view `social_audit_top`. Only a signed-in admin can read either. The page makes one small read when it opens and
  nothing runs on a schedule.
- **It's a snapshot.** The table was filled on 2026-12-19 from one-off pulls of Facebook, Instagram, Threads, Bluesky
  and Substack, plus what the Social dashboard already held for X and LinkedIn. X only has 2026 until the account's
  data archive is added. To refresh, the pulls have to be run again; the date in the page's note line is typed by hand.
- **Helper tables from the pulls** can stay or go: `fb_posts_history`, `ig_posts_history`, `social_history_raw`,
  `social_history_jobs`, `fb_history_job`, `ig_history_job`, `fb_history_view_reqs`. The page does not read them.

## The B logo in the Image / Video builders (since 2026-12-23, all five since 2026-12-26)

- **Where:** admin Social page, Post, Image / Video, Custom post (`social.html`). The circle is drawn by `drawTbiB` from
  `TBI_B_PATH`, a trace of Saul's `TBI_B.png` on a 1000 x 1000 square. Red (`#ff003a`, the default) or black, per photo.
- **From a story, Collage and Reel (since 2026-12-26):** same `drawTbiB`, red only. They no longer read
  `site-assets/tbi-mark.png` (the old "TBI" lettering) or the old browser key `ig_tbi_b64`. "Load a different icon" on From a
  story still works: it saves to `ig_icon2_b64` and replaces the B in those three builders on that browser only.
- **Joke / question card (since 2026-12-24):** same `drawTbiB`. The Red / Black choice shows when Branding is B logo or Both,
  and Save as default keeps it (`badgecolor` in `pipeline_config`, key `joke_card_defaults`).
  Size, horizontal and vertical sliders move the B anywhere on the card; a corner button puts it back in that corner. The
  position is kept as a share of the card, so it lands in the same spot on the 9:16 and the 4:5.
- **Ombre opacity** (`textBox.ombreOp`, 0 to 1, default 1) scales the ombre's color only, never the text.

## Previews and large photos in the social queue (since 2026-12-26)

- **Where:** admin Social page, Queue & Schedule. Every post in Queue, Staged and Calendar has a Preview button that draws the
  post the way each of its services will show it. Photos there and in Compose open large when clicked. It all comes from
  `assets/social-preview.js`; the buttons are added in `social.html` (`previewButtons`, `queuePhoto`).
- **It copies the posting code.** `plan()` in that file works out what each service is sent: which photos, whether the link becomes
  a card, what gets cut. When dispatch or a posting function changes in Supabase, change `plan()` too, then check them against
  each other: save the live functions to a folder and run `tools/check-social-preview.js` (how is at the top of the file). It
  sends nothing. On 2026-12-26 all 1,063 queued posts matched.
- **Link cards** come from the Supabase function `link-card` (source in `supabase/functions/link-card/`), asked only when a preview
  is opened. It only reads, and only for a signed-in admin. A story that isn't out yet is read from Ghost, so roundups scheduled
  ahead have their card. It cuts Bluesky headlines at a straight apostrophe on purpose, because the `bluesky` function does: fix
  one and fix `barTag` in the other.
- **The looks were measured on 2026-12-26** from our own posts on each service's website: photo shapes, where the headline sits,
  where the text folds. The phone apps can fold in a different spot.
- **More than 1,000 posts.** Supabase sends at most 1,000 rows per request and the queue passed that on 2026-12-26, so Queue and
  Calendar were leaving out the last 63. They now read in pages (`queuedPosts()`). Still reading only 1,000: the spacing rules
  (`cadenceContext`), Auto-fill, "Next available" (`upcomingSlots`) and Spread out (`spreadQueue`).

## Games in the admin (since 2026-12-27)

- **When a play counts:** in a story, the first real move (a choice in the Trolley Problem, a swap in This Old Victorian), not a
  view or a scroll past. On a game's own page, the first tap or key. Every game writes the same two things straight to Supabase:
  one `play` row in `game_plays`, and `reader_presence` beats while they keep going, which is what "Reading right now" shows. A
  game running as a banner inside a story uses a path of its own there, `/trolley-embed/`, `/this-old-victorian-embed/`, `/twin-speaks-embed/`, `/typograph-embed/` or `/can-i-park-here-embed/`.
  There's no page at those addresses.
- **A new game has to be added in two places** or the admin doesn't know it's a game: `GAME_PAGES` and `GAME_BANNERS` in
  `dashboard.html` (otherwise its row looks like a story and its link goes to a missing page), and `STATS_GAMES` in `games.html`
  (otherwise it's left out of "Views & plays").
- **How long somebody stays in "Reading right now":** the panel looks back two and a half minutes. The Trolley Problem and Fog City
  Frenzy stop reporting half an hour after the page was opened, played or not. That's fine for a game that takes five minutes. This
  Old Victorian goes on for hours, so since 2026-12-27 (4:19 am) it goes by the last tap instead: anybody who's touched it in the
  last five minutes is still playing. A new game that takes longer than half an hour should copy this one's rule.
- **Google's ad crawler** (`Mediapartners-Google`) opens a game's page after readers do, and counts as a view on the older games.
  This Old Victorian leaves it out. It never counts as a play.
- **The Trolley Problem's banner counted too many people as reading:** coming back to a tab with the banner in it sent a beat
  whether or not they'd played. Its `play` count was always right. The banner has been off since 2026-12-27.

## Health checks

- 2026-12-22: **The scheduled refresh call was refused twice, at 08:00 and 16:00 UTC.** `tbi-events-crawl` fired both
  times, and the content engine's host answered "429 Too Many Requests" (see `net._http_response`). The 00:00 UTC call
  and all three the day before went through. Cause not found: the engine's code and Render's logs are not readable
  from here. The listings refreshed anyway, because the engine crawls whenever its host wakes up: San Francisco at
  08:56, 09:48, 13:29 and 16:52 UTC, Los Angeles at 13:34 UTC. The wake-ups came from the keep-alive ping and from
  two health checks made by hand. So the refresh currently depends on the host being woken, not on the 8-hour clock.
  Not fixed; raised with Saul.
- 2026-12-22: **Link guard and keep-forever guard proven on real crawls.** Across those five crawls every write
  returned 200, 201 or 204. Afterwards the five hand-set links still held, no crawler row had been flagged as
  hand-set, the 47 Manual rows were untouched and none hidden, and the 88 kept listings were intact.
- 2026-12-22: After theme round 50, all 12 roundups (4 published, 8 scheduled) checked on desktop and phone: 32
  event photos, each inside its own pick's card; no card in two pieces; no paragraph left outside its card. Bullets
  match paragraph size on six stories checked live; the What It's Like card is unchanged.
- 2026-12-21: Kept-listings scan switched on: the first run read 122 stories and 94 listing links, and kept 88
  listings. The guard for hand-set "More tickets & info" links went in the same day.
- 2026-10-07 — Full audit. Render service up, 653 upcoming events, all four
  live sites returning 200. Bluesky, Substack, Threads and X all delivering.
  Supabase management token found expired and needs rotating.
- 2026-08-13 — Last code change before this entry.
