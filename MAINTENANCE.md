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
- **Private pages stay here:** `events.thebolditalic.com/advertise/order`, `/fix`, `/review` and `/offer` (receipts,
  fixes, Saul's approve buttons, writers' offers) are `advertise.html`, which loads the same script. Their links carry
  private keys, so they stay off the main site, where ad and analytics scripts run. An LA order's links end in `&city=la`,
  and `vercel.json` serves those from `la-advertise.html`: the same shell under the Los Angeles header.
  `/advertise` itself, and the form addresses without an order key (`?o=`), redirect to the main site (`vercel.json`).
- **The footer's Quick Links** are Ghost's secondary menu (Settings, Navigation). "Advertise With Us" was added under About Us
  on 2026-12-15 and points to `/advertise/`; `assets/la-header.js` turns that into `/la-advertise/` on Los Angeles pages.
  The theme only shows Quick Links on screens wider than 1200 pixels. A block in the site header marked "Quick Links in the
  footer on phones and tablets" shows the same list below that (copy in `ghost/site-header-quick-links.html`; delete the block
  to undo it, or move it into the theme's `tbi-site.css` next to the footer rules at the next theme build). Stories hide it.
- **Redirects on the main site:** `/advertising` and `/sponsor` lead to `/advertise/`. Until 2026-12-14 the Ghost
  redirects file sent all three to the homepage: `^/advertise/?$: /`, `^/advertising/?$: /`, `^/sponsor/?$: /`.
  **This broke once already:** on 2026-12-15 a new redirects file built from an older copy brought those three lines back and
  /advertise went to the homepage until 2026-12-16. Every new redirects file has to leave out `^/advertise/?$` and point the
  other two at `/advertise/`. Browsers remember these redirects for a year, so a visitor who hit the old one may need a private window.
- **The look of Stripe's page** (our name, logo, colors) is set by `look()` in `supabase/functions/store/pay.ts`, with pictures in
  `assets/store/brand/`. Saul's Stripe account itself is under his own name. If Stripe ever refuses the look, buyers get a plain page.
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
- **What a listing must have:** a photo, what it's called, the date, the name of the place, the address, what kind of
  event it is, a description, and the sender's name and email. The link is optional. The form (`check()` in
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

## Pages both cities share (since 2026-12-15)

- About Us, staff, Pitch Please, How to Write, the privacy policy, the independent media statement and the ethics policy exist
  once, with the San Francisco header. Opened with `#la` on the end they wear the Los Angeles header and menu, copied live
  from `/la/`. Google ignores `#la`, so there are no duplicates.
- `assets/la-header.js` does it. Ghost loads it from Settings, Code injection, Site header: the block marked
  "Los Angeles header on shared pages" (copy in `ghost/site-header-la.html`). It also runs on every page that already has the
  Los Angeles header, where it adds `#la` to links to shared pages and sends "Advertise with us" to `/la-advertise/`.
  San Francisco pages never load it.
- **To share another page:** add its address to `SHARED` in `assets/la-header.js` and push.
- **To undo all of it:** delete that block from the site header. Until 2026-12-15 only About did this, with its own script,
  kept in `ghost/old/about-la-header-2026-12-14.html`.

## Weekly roundups in Los Angeles (since 2026-12-16)

- A story titled like "What to do in Los Angeles this week: Dec. 14 to 20, 2026" comes down by itself when its last day is
  over, Pacific time: out of its box at the top of `/la/`, and out of Featured stories on thebolditalic.com/la. It stays
  under The latest there. No new roundup is needed: the box fills itself from listings, like any empty one.
- The last day is read from the headline, so nobody sets a date or a tag. The headline has to say "this week" or start with
  "What to do", with the dates in it. With "What to do", "this week" and no dates, it gets seven days.
- The rule is `roundupIsOver` in two places: `tools/build-la.js` here, and `partials/tbi/edition-home-la.hbs` in the Ghost
  theme (round 26 on). Change both. Its row stays in `la_featured_slots` until something else is put in that box.
- San Francisco is not affected.

## The Ghost theme that is live (since 2026-12-16)

- The active theme in Ghost is **`edger-7-round26b-newsletter-placeholder`**. It is round 26
  (`edger-7-round26-la-roundup-ends`) with one change: in `partials/subscribe-form.hbs` the hidden error line no longer
  holds the theme maker's leftover placeholder text. The line is now an empty `<p class="error-detail" data-members-error></p>`,
  and Ghost still fills it with the real message when a signup fails.
- **Building the next round:** start from a fresh download of the live theme, or carry that one-line change forward.
  A round built from an older copy puts the stray word back on every page.
- To undo: activate round 26 again in Ghost. All 20 design settings match the theme's own defaults, so switching between
  rounds changes none of them.

## Health checks

- 2026-10-07 — Full audit. Render service up, 653 upcoming events, all four
  live sites returning 200. Bluesky, Substack, Threads and X all delivering.
  Supabase management token found expired and needs rotating.
- 2026-08-13 — Last code change before this entry.
