import { params } from "$src/params";
import { resolveUuidByUsername } from "#lib/shared/api/skycrypt-api.remote";

const matches = (param: keyof typeof params, value: string) =>
  !(params[param]["~standard"].validate(value) as { issues?: unknown }).issues;

/** Reads a username or UUID, optionally followed by `/` and a profile name or ID, by the same rules as /stats URLs. */
export function parsePlayerSearch(search: string) {
  const [ign, profile, ...rest] = search.split("/").map((part) => part.trim());
  if (rest.length || !matches("ign", ign) || (profile !== undefined && !matches("profile", profile))) return null;
  return { ign, profile };
}

/** Throws when no player has the name. A UUID or a name too short for the lookup is left to the profile page. */
export async function findPlayer(ign: string): Promise<{ ign: string; uuid?: string }> {
  if (ign.length < 3 || ign.length > 16) return { ign };
  const { username = ign, uuid } = await resolveUuidByUsername({ username: ign });
  return { ign: username, uuid };
}
