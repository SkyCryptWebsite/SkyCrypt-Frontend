import { toast } from "svelte-sonner";
import { errorMessage } from "#lib/shared/error-message";
import { getDashboard } from "./dashboard.remote";
import { setDeveloperMode } from "./settings/settings.remote";

export async function updateDeveloperMode(enabled: boolean) {
  const release = getDashboard().withOverride((current) => ({
    ...current,
    user: { ...current.user, developerMode: enabled }
  }));
  try {
    await setDeveloperMode(enabled);
    // A fresh request reads the session cookie Better Auth just updated.
    await getDashboard().refresh();
    toast.success(enabled ? "Developer mode turned on." : "Developer mode turned off.");
  } catch (error) {
    toast.error(errorMessage(error, "Unable to update developer mode. Please try again."));
  } finally {
    release();
  }
}
