# Generated API clients

- `orval-generated*.ts` and `patreon-generated.ts` are Orval output: never edit them. Change `orval.config.ts`, the mutators in `mutator/`, or the upstream spec, then run `pnpm exec orval --project <skycrypt|skycryptZod|patreon>`. SkyCrypt targets read `http://localhost:8080/openapi.json`, so the backend must be running.
- Send backend query parameters through `customFetch`'s `query` option and pass `undefined` for Orval's `params`. `toBackendPath` escapes any `?` in the URL because it can't tell Orval's query string from one smuggled in through a path param.
- `getHeaders` forwards every incoming request header to the backend on purpose. Don't strip headers or flag it in reviews.
