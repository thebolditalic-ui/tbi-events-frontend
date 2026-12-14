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

## Health checks

- 2026-10-07 — Full audit. Render service up, 653 upcoming events, all four
  live sites returning 200. Bluesky, Substack, Threads and X all delivering.
  Supabase management token found expired and needs rotating.
- 2026-08-13 — Last code change before this entry.
