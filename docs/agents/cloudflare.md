# Cloudflare and routing

The `shiiyu.moe` zone sits in front of everything. Its rules live in Cloudflare, not this repo: confirm with the user before changing them. Routing, redirects and caching belong in nginx (GitOpsConfig repo, `nginx/conf.d`), not Traefik or Dokploy domain settings.

Each rule below exists because breaking it broke production:

- Never block HTTP/1.x or allow only HTTP/3. That once locked Googlebot out and hurt search rankings.
- Every page calls `/_app/remote/*`; a challenge or rate limit there breaks the site. Never add Cloudflare cache rules for `/_app/*`; nginx handles caching.
- nginx may keep `/_app/version.json` for seconds only. Open tabs compare it with their own build, so a copy that outlived a deploy made thousands of them reload in a loop until the frontend stopped answering.
- Clients may send `X-Known-Bot: true` so the backend serves stored data instead of spending a Hypixel API request. Don't strip or restrict it. Count bots with `X-Verified-Bot`, which Cloudflare sets and clients can't spoof.
- `api.shiiyu.moe` requests with an `x-api-key` header skip the bot rules, and Bot Fight Mode is off for that host because it challenged third-party integrations.
- Allow AI crawlers and AI search bots. Block only scrapers and SEO crawlers such as AhrefsBot.
- These must stay reachable without a browser; check them after any rule change: `logs`, `dokploy`, `u`, `arcane`, `drizzle`, `tinyauth` (MCP clients send no Referer), and the Google tag gateway path on sky (`/sc7/`), which serves the Google tag and carries analytics hits. Visitors in the EEA, UK and Switzerland are the exception: Google makes their browsers send hits straight to `region1.google-analytics.com`.
- Keep the Google tag gateway on: it adds the Google tag to every page, and `src/app.html` only sends that tag its `config` command. Don't load the tag from our code too. Google runs only the copy that loads first, and two different copies once left most visits uncounted.
- nginx must never route `/api/internal` publicly.
