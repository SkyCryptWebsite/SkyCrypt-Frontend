import { goto } from "$app/navigation";
import { resolve } from "$app/paths";
import { page } from "$app/state";
import { toast } from "svelte-sonner";

export const signInHref = () => `${resolve("/login")}?redirectTo=${encodeURIComponent(page.url.pathname)}`;

export function askToSignIn() {
  toast("Sign in to react.", {
    // eslint-disable-next-line svelte/no-navigation-without-resolve -- Resolved above.
    action: { label: "Sign in", onClick: () => void goto(signInHref()) }
  });
}
