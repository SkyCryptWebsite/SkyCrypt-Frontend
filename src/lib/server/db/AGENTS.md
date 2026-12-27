# Database

- Edit schemas in `schema/`, run `pnpm db:generate` and review the SQL and metadata it writes to `drizzle/`. Never rewrite an applied migration. Drizzle CLI commands need `DATABASE_URL` in the environment.
- Beta and stable share the production database, and whichever starts first applies the migration, so a migration must keep the older release working. Drop a column in two releases: first remove it from the schema and code, and edit the generated SQL to `DROP NOT NULL` where new rows would fail. Then, once stable runs that code, drop it with `pnpm db:generate --custom`.
- `pnpm auth:schema` regenerates `schema/auth.schema.ts` from `src/lib/server/auth.ts`; generate the migration separately.
- `pnpm db:push` changes the configured database directly: local schema work only. Schema changes ship as committed migrations.
- Server startup applies migrations through `src/hooks.server.ts`; builds skip them. `pnpm db:start` runs local PostgreSQL.
