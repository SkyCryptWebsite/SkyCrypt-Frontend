# Reading production logs and traces

Server logs are evlog wide events, shown in the Dokploy Logs tab and shipped to HyperDX when `HYPERDX_OTLP_ENDPOINT` is set (dev writes `.evlog/logs`, read with `pnpm exec evlog logs`). Traces come from `src/instrumentation.server.ts`; `traceHandler` in `src/hooks.server.ts` puts the trace id on each wide event. `OTEL_TRACES_SAMPLER_ARG` sets the share of requests that get a trace, so count requests in the logs, not in the traces.

Check these before reporting a HyperDX finding as a bug:

- There are no server-kind spans; the request root is the internal `sveltekit.handle.root` span, so `clickstack_service_health` is empty. Use the wide events or the root spans.
- Until the end of December 2026, `getActiveBanners` and `listLatestPostsForNotifications` were streams. Their old traces last as long as the tab stayed open, so leave them out of latency figures. Events with `stream.firstByteMs` are older still.
- Browser reports with an empty `client.release` come from tabs loaded before release tagging (22 Nov 2026). Old tabs never reload, so `/api/tunnel` (Sentry, removed 12 Oct 2026) and old icon and manifest paths still get hits.
- Stale-chunk errors ("Failed to fetch dynamically imported module", "Importing a module script failed") mostly come from hover preloads, which SvelteKit passes to `handleError` before checking `version.json`. Don't add reload logic to `handleError`; it would navigate to links the user only hovered.
- Check `verifiedBot` before blaming a URL on our code; crawlers keep requesting old links such as `/stats/null`.
- Cloudflare 504s on `/_app/*` with an "early hints" user agent are Cloudflare's Early Hints requests, not origin failures.
