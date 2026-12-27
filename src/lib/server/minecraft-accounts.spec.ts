import { APIError } from "better-auth/api";
import { expect, it, vi } from "vitest";
import { needsMcIdReconnect } from "./minecraft-accounts";

vi.mock("#lib/server/db", () => ({ db: {} }));

const refreshFailure = (cause: unknown) =>
  APIError.from("BAD_REQUEST", { message: "Failed to get a valid access token", code: "FAILED" }, { cause });

it.each([
  ["MC-ID rejects the refresh token", refreshFailure({ status: 400, error: "invalid_grant" }), true],
  ["the link is gone", APIError.from("BAD_REQUEST", { message: "Account not found", code: "ACCOUNT_NOT_FOUND" }), true],
  ["MC-ID is down", refreshFailure({ status: 502 }), false],
  ["MC-ID rate limits us", refreshFailure({ status: 429 }), false],
  ["MC-ID is unreachable", refreshFailure(new TypeError("fetch failed")), false]
])("when %s", (_, error, reconnect) => {
  expect(needsMcIdReconnect(error)).toBe(reconnect);
});
