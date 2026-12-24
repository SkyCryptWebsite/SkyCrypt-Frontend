# Cloudflare and routing

The `shiiyu.moe` zone sits in front of everything. Its rules live in Cloudflare, not this repo: confirm with the user before changing them. Routing, redirects and caching belong in nginx (GitOpsConfig repo, `nginx/conf.d`), not Traefik or Dokploy domain settings.

Each rule below exists because breaking it broke production:

- Never block HTTP/1.x or allow only HTTP/3. That once locked Googlebot out and hurt search rankings.
- Every page calls `/_app/remote/*`; a challenge or rate limit there breaks the site. Never add Cloudflare cache rules for `/_app/*`; nginx handles caching.
- Clients may send `X-Known-Bot: true` so the backend serves stored data instead of spending a Hypixel API request. Don't strip or restrict it. Count bots with `X-Verified-Bot`, which Cloudflare sets and clients can't spoof.
- `api.shiiyu.moe` requests with an `x-api-key` header skip the bot rules, and Bot Fight Mode is off for that host because it challenged third-party integrations.
- Allow AI crawlers and AI search bots. Block only scrapers and SEO crawlers such as AhrefsBot.
- These must stay reachable without a browser; check them after any rule change: `logs`, `dokploy`, `u`, `arcane`, `drizzle`, `tinyauth` (MCP clients send no Referer), and the Google tag gateway measurement path on sky (`PUBLIC_GA_SCRIPT_URL`), which carries every analytics hit.
- nginx must never route `/api/internal` publicly.
- `getHeaders` in `src/lib/shared/api/mutator/custom-instance.ts` forwards every request header to the backend on purpose.
- Profile pages only fetch the embed (social tags) for crawlers, told apart by `isBrowserVisit` in `src/lib/server/visitor.ts`. The HTML therefore differs per visitor: never cache `/stats/*` pages at the edge.
