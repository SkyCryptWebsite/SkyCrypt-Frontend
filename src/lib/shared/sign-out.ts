import { resolve } from "$app/paths";
import { toast } from "svelte-sonner";
import { authClient } from "#lib/shared/auth-client";

/** Signs out and opens the login page. Returns `false`, after telling the user, when that failed. */
export async function signOut() {
  const failed = await authClient.signOut().then(
    ({ error }) => !!error,
    () => true
  );
  if (failed) toast.error("Unable to sign out. Please try again.");
  else window.location.assign(resolve("login"));
  return !failed;
}
