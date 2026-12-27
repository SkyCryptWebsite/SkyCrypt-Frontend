import { describe, it, vi } from "vitest";
import { findPlayer, parsePlayerSearch } from "./player-search";

const { lookup } = vi.hoisted(() => ({
  lookup: vi.fn(async ({ username }: { username: string }) => ({ username: username.toUpperCase(), uuid: "abc" }))
}));
vi.mock("#lib/shared/api/skycrypt-api.remote", () => ({ resolveUuidByUsername: lookup }));

const uuid = "550e8400e29b41d4a716446655440000";

describe("parsePlayerSearch", () => {
  it.for([
    ["a", "a", undefined],
    ["test_user", "test_user", undefined],
    ["1234567890123456", "1234567890123456", undefined],
    [uuid, uuid, undefined],
    ["550e8400-E29B-41d4-A716-446655440000", "550e8400-E29B-41d4-A716-446655440000", undefined],
    ["Player123/Cucumber", "Player123", "Cucumber"],
    ["  notch / main  ", "notch", "main"],
    [`Player123/${uuid}`, "Player123", uuid],
    [`${uuid}/main`, uuid, "main"]
  ])("reads %j", ([search, ign, profile], { expect }) => {
    expect(parsePlayerSearch(search!)).toEqual({ ign, profile });
  });

  it.for([
    "",
    "   ",
    "/",
    "12345678901234567",
    "Player Name",
    "player@123",
    "player#test",
    "550e8400-e29b-41d4",
    "550e8400-e29b-41d4-a716-44665544000g",
    "/main",
    "player/",
    "player/123abc",
    "player/550e8400e29b41d4a716",
    "player/profile/extra"
  ])("rejects %j", (search, { expect }) => {
    expect(parsePlayerSearch(search)).toBeNull();
  });
});

describe("findPlayer", () => {
  it("looks up a name", async ({ expect }) => {
    expect(await findPlayer("notch")).toEqual({ ign: "NOTCH", uuid: "abc" });
  });

  it.for(["ab", uuid])("leaves %s to the profile page, as the lookup refuses it", async (ign, { expect }) => {
    lookup.mockClear();

    expect(await findPlayer(ign)).toEqual({ ign });
    expect(lookup).not.toHaveBeenCalled();
  });
});
