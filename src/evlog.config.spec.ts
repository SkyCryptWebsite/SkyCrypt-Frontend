import { DrizzleQueryError } from "drizzle-orm/errors";
import { initLogger, log, toLoggerConfig, type DrainContext } from "evlog";
import { expect, it, vi } from "vitest";
import evlogConfig from "../evlog.config";

const query = 'select "id" from "session" where "token" = $1';

it.for([
  ["one value", ["s3cret-token"]],
  ["several lines", ["first s3cret\nsecond s3cret"]],
  ["a value that looks like a stack trace", ["a\n    at s3cret\nb s3cret", "s3cret"]]
] as const)("keeps query values out of the logs: %s", async ([, params]) => {
  const drain = vi.fn<(context: DrainContext) => void>();
  const output = vi.spyOn(console, "error").mockImplementation(() => {});
  initLogger({ ...toLoggerConfig({ ...evlogConfig, environment: "production" }), drain });
  const failed = new DrizzleQueryError(query, [...params], new Error("connect ECONNREFUSED"));

  log.error({ action: "test.direct", error: failed });
  log.error({ action: "test.wrapped", error: new Error("Failed to get session", { cause: failed }) });

  await vi.waitFor(() => expect(drain).toHaveBeenCalledTimes(2));
  const logged = JSON.stringify([drain.mock.calls, output.mock.calls]);
  expect(logged.match(/Failed query: select/g)?.length).toBeGreaterThan(1);
  expect(logged).toMatch(/evlog\.config\.spec\.ts:\d+/);
  expect(logged).not.toContain("s3cret");
});
