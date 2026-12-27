import { setImmediate } from "node:timers/promises";
import { expect, it, vi } from "vitest";
import { db } from "./index";

vi.mock("$app/env/private", () => ({ DATABASE_URL: "postgres://localhost:1/none" }));

it("closes the pool when the server shuts down, so the process can exit", async () => {
  process.emit("sveltekit:shutdown");
  await setImmediate();
  await expect(db.execute("select 1")).rejects.toMatchObject({ cause: { code: "CONNECTION_ENDED" } });
});
