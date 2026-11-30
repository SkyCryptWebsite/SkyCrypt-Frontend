# Database

- Edit schemas in `schema/`, run `pnpm db:generate` and review the SQL and metadata it writes to `drizzle/`. Never rewrite an applied migration. Drizzle CLI commands need `DATABASE_URL` in the environment.
- `pnpm auth:schema` regenerates `schema/auth.schema.ts` from `src/lib/server/auth.ts`; generate the migration separately.
- `pnpm db:push` changes the configured database directly: local schema work only. Schema changes ship as committed migrations.
- Server startup applies migrations through `src/hooks.server.ts`; builds skip them. `pnpm db:start` runs local PostgreSQL.
