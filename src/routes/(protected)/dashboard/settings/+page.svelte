<script lang="ts">
  import { resolve } from "$app/paths";
  import { Badge } from "$ui/badge";
  import { Button } from "$ui/button";
  import * as Dialog from "$ui/dialog";
  import * as Field from "$ui/field";
  import { Input } from "$ui/input";
  import * as Item from "$ui/item";
  import { Spinner } from "$ui/spinner";
  import { Switch } from "$ui/switch";
  import DownloadIcon from "@lucide/svelte/icons/download";
  import MonitorIcon from "@lucide/svelte/icons/monitor";
  import SmartphoneIcon from "@lucide/svelte/icons/smartphone";
  import { toast } from "svelte-sonner";
  import ActionButton from "#lib/components/dashboard/ActionButton.svelte";
  import { restoreFocus } from "#lib/components/dashboard/focus";
  import { formatDate } from "#lib/components/dashboard/format";
  import { authClient } from "#lib/shared/auth-client";
  import { errorMessage, SESSION_EXPIRED } from "#lib/shared/error-message";
  import { signOut } from "#lib/shared/sign-out";
  import { getDashboard } from "../dashboard.remote";
  import { updateDeveloperMode } from "../developer-mode";
  import GlassCard from "../glass-card.svelte";
  import TitleCard from "../title-card.svelte";
  import { sessionDevice } from "./session-device";
  import { deleteAccount, exportData, getSessions, revokeSession, setDeveloperMode } from "./settings.remote";

  const sessions = $derived(await getSessions());
  const developerMode = $derived((await getDashboard()).user.developerMode);
  const otherSessions = $derived(sessions.filter((session) => !session.current));
  const canDelete = $derived(sessions.some((session) => session.current && session.fresh));
  let signingOut = $state(false);
  let revoking = $state<string | null>(null);
  let exporting = $state(false);
  let deleting = $state(false);
  let deleteOpen = $state(false);
  let confirmation = $state("");
  let deleteError = $state("");
  async function signOutSession(id?: string) {
    revoking = id ?? "all";
    const release = getSessions().withOverride((current) =>
      current.filter((session) => (id ? session.id !== id : session.current))
    );
    try {
      if (id) {
        await revokeSession(id);
      } else {
        const result = await authClient.revokeOtherSessions();
        if (result.error) {
          toast.error(result.error.status === 401 ? SESSION_EXPIRED : "Unable to sign out. Please try again.");
          return;
        }
      }
      await getSessions().refresh();
      toast.success(id ? "Session signed out." : "Other sessions signed out.");
    } catch (error) {
      toast.error(errorMessage(error, "Unable to sign out. Please try again."));
    } finally {
      release();
      revoking = null;
      restoreFocus();
    }
  }

  async function downloadData() {
    exporting = true;
    try {
      const data = await exportData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `skycrypt-account-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Your data export is ready.");
    } catch (error) {
      toast.error(errorMessage(error, "Unable to export your data. Please try again."));
    } finally {
      exporting = false;
    }
  }

  async function removeAccount(event: SubmitEvent) {
    event.preventDefault();
    if (confirmation !== "DELETE" || deleting) return;
    deleting = true;
    deleteError = "";
    try {
      await deleteAccount("DELETE");
      window.location.assign(resolve("/"));
    } catch (error) {
      deleteError = errorMessage(error, "Unable to delete your account. Please try again.");
      deleting = false;
    }
  }
</script>

<TitleCard title="Account settings" description="Manage developer mode, your sessions and personal data." />

<GlassCard
  title="Where you’re signed in"
  description="Sign out of anything you don’t recognize. It can take up to five minutes to take effect.">
  <Item.Group class="gap-2">
    {#each sessions as session (session.id)}
      {const device = $derived(sessionDevice(session.userAgent))}
      <Item.Root variant="outline" size="sm">
        <Item.Media variant="icon">
          {#if device.mobile}<SmartphoneIcon />{:else}<MonitorIcon />{/if}
        </Item.Media>
        <Item.Content class="min-w-0">
          <Item.Title class="flex-wrap" title={session.userAgent}>
            {device.name}
            {#if session.current}<Badge variant="outline">This device</Badge>{/if}
          </Item.Title>
          <Item.Description class="line-clamp-none tabular-nums">
            Signed in {formatDate(session.createdAt)} from {session.ipAddress || "an unknown address"}. Expires
            {formatDate(session.expiresAt)}.
          </Item.Description>
        </Item.Content>
        {#if !session.current}
          <Item.Actions>
            <ActionButton
              variant="outline"
              busy={revoking === session.id}
              blocked={revoking !== null}
              aria-label={`Sign out of ${device.name}, signed in ${formatDate(session.createdAt)}`}
              onclick={() => signOutSession(session.id)}>
              {revoking === session.id ? "Signing out…" : "Sign out"}
            </ActionButton>
          </Item.Actions>
        {/if}
      </Item.Root>
    {/each}
  </Item.Group>
  {#if otherSessions.length}
    <ActionButton
      variant="outline"
      class="w-fit"
      busy={revoking === "all"}
      blocked={revoking !== null}
      onclick={() => signOutSession()}>
      {revoking === "all" ? "Signing out…" : "Sign out everywhere else"}
    </ActionButton>
  {/if}
</GlassCard>

<GlassCard title="Developer mode">
  <Field.Field orientation="horizontal" data-disabled={!!setDeveloperMode.pending}>
    <Field.FieldContent>
      <Field.FieldLabel for="developer-mode">Show developer tools</Field.FieldLabel>
      <Field.FieldDescription>
        Adds the API key page to the menu. A key you already have keeps working when this is off.
      </Field.FieldDescription>
    </Field.FieldContent>
    <Switch
      id="developer-mode"
      aria-disabled={!!setDeveloperMode.pending}
      bind:checked={
        () => developerMode,
        (enabled) => {
          if (!setDeveloperMode.pending) void updateDeveloperMode(enabled);
        }
      } />
  </Field.Field>
</GlassCard>

<GlassCard title="Your data">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <p class="max-w-prose min-w-0 flex-1 basis-72 text-sm text-muted-foreground">
      Download the personal data stored with your account as a JSON file. Your SkyBlock stats come from Hypixel and
      aren’t part of it. Neither are API keys, because we can’t read them.
    </p>
    <ActionButton variant="outline" icon={DownloadIcon} busy={exporting} blocked={deleting} onclick={downloadData}>
      {exporting ? "Preparing…" : "Download your data"}
    </ActionButton>
  </div>
</GlassCard>

<GlassCard title="Delete account">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <p class="max-w-prose min-w-0 flex-1 basis-72 text-sm text-muted-foreground">
      Removes your SkyCrypt account, linked accounts, profile emoji and API key for good. Your Minecraft and Hypixel
      accounts stay as they are.
    </p>
    <Button
      variant="destructive"
      onclick={() => {
        confirmation = "";
        deleteError = "";
        deleteOpen = true;
      }}>
      Delete account
    </Button>
  </div>
</GlassCard>

<Dialog.Root bind:open={deleteOpen}>
  <Dialog.Content
    class="standard:glass standard:bg-transparent"
    onInteractOutside={(event) => {
      if (deleting) event.preventDefault();
    }}
    onEscapeKeydown={(event) => {
      if (deleting) event.preventDefault();
    }}
    showCloseButton={!deleting}>
    <Dialog.Header>
      <Dialog.Title>{canDelete ? "Delete your SkyCrypt account?" : "Sign in again first"}</Dialog.Title>
      <Dialog.Description>
        {canDelete
          ? "This can’t be undone. Download your data first if you want to keep a copy."
          : "You signed in more than a day ago. To make sure it’s you, sign out, sign in again, then come back here to delete your account."}
      </Dialog.Description>
    </Dialog.Header>
    {#if canDelete}
      <form id="delete-account" onsubmit={removeAccount}>
        <Field.Field data-invalid={!!deleteError} data-disabled={deleting}>
          <Field.FieldLabel for="delete-confirmation">Type DELETE to confirm</Field.FieldLabel>
          <Input
            id="delete-confirmation"
            bind:value={confirmation}
            disabled={deleting}
            autocomplete="off"
            spellcheck={false}
            aria-invalid={!!deleteError}
            aria-describedby={deleteError ? "delete-error" : undefined} />
          {#if deleteError}<Field.FieldError id="delete-error" role="alert">{deleteError}</Field.FieldError>{/if}
        </Field.Field>
      </form>
    {/if}
    <Dialog.Footer>
      <Button variant="outline" disabled={deleting} onclick={() => (deleteOpen = false)}>Cancel</Button>
      {#if canDelete}
        <Button
          variant="destructive"
          type="submit"
          form="delete-account"
          disabled={confirmation !== "DELETE" || deleting}
          aria-busy={deleting}>
          {#if deleting}<Spinner data-icon="inline-start" />{/if}
          {deleting ? "Deleting…" : "Delete account"}
        </Button>
      {:else}
        <ActionButton
          busy={signingOut}
          onclick={async () => {
            signingOut = true;
            if (!(await signOut())) signingOut = false;
          }}>
          Sign out
        </ActionButton>
      {/if}
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
