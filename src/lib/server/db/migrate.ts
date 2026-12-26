import { DATABASE_URL } from "$app/env/private";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { log } from "evlog";
import postgres from "postgres";

export async function runMigrations() {
  log.info("migrate", "Starting migrations...");

  // Own client without the app pool's query_timeout, so a long migration isn't cancelled.
  await using client = postgres(DATABASE_URL, { max: 1 });
  await migrate(drizzle(client), { migrationsFolder: "drizzle" });
  log.info("migrate", "All migrations complete");
}
