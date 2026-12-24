<script lang="ts">
  import { page } from "$app/state";
  import { sessionDevice } from "$routes/(protected)/dashboard/settings/session-device";
  import * as Alert from "$ui/alert";
  import * as AlertDialog from "$ui/alert-dialog";
  import * as Avatar from "$ui/avatar";
  import { Badge } from "$ui/badge";
  import { Button } from "$ui/button";
  import * as Dialog from "$ui/dialog";
  import * as Field from "$ui/field";
  import { Label } from "$ui/label";
  import * as Select from "$ui/select";
  import { Switch } from "$ui/switch";
  import { Textarea } from "$ui/textarea";
  import BanIcon from "@lucide/svelte/icons/ban";
  import LogOutIcon from "@lucide/svelte/icons/log-out";
  import ShieldIcon from "@lucide/svelte/icons/shield";
  import UserCheckIcon from "@lucide/svelte/icons/user-check";
  import { toast } from "svelte-sonner";
  import ActionButton from "#lib/components/dashboard/ActionButton.svelte";
  import Fact from "#lib/components/dashboard/Fact.svelte";
  import { focusInvalid, restoreFocus } from "#lib/components/dashboard/focus";
  import { formatDate, formatDateTime, formatNumber } from "#lib/components/dashboard/format";
  import Panel from "#lib/components/dashboard/Panel.svelte";
  import { BAN_DURATIONS } from "#lib/shared/admin";
  import { errorMessage } from "#lib/shared/error-message";
  import { roleLabels, roleRank, UserRole } from "#lib/shared/roles";
  import { getStaffContext } from "../../admin.remote";
  import AuditList from "../../audit-list.svelte";
  import { accessRequestHref, auditActor, keyHref, rateLimitRequestHref } from "../../links";
  import PageHeader from "../../page-header.svelte";
  import StatusBadge from "../../status-badge.svelte";
  import {
    banUser,
    getUserDetail,
    revokeUserSessions,
    setDeveloperMode,
    setUserRole,
    unbanUser
  } from "../users.remote";

  const id = $derived(page.params.id ?? "");
  // One async derived for both, so they load in parallel without an await waterfall.
  const [detail, staff] = $derived(await Promise.all([getUserDetail(id), getStaffContext()]));
  const user = $derived(detail.user);
  const can = $derived({
    ban: staff.permissions.banUsers && detail.outranked,
    revoke: staff.permissions.revokeSessions && detail.outranked,
    setRole: staff.permissions.setRoles && detail.outranked,
    edit: staff.permissions.editUsers && detail.outranked
  });
  // Only roles below the staff member's own rank can be handed out.
  const assignableRoles = $derived(
    Object.values(UserRole).filter((role) => roleRank(role) < roleRank(staff.user.role))
  );

  let unbanOpen = $state(false);
  let unbanNote = $state("");
  let banOpen = $state(false);
  let roleOpen = $state(false);
  let revokeOpen = $state(false);
  let banDuration = $state<keyof typeof BAN_DURATIONS>("7d");
  let role = $state<UserRole>(UserRole.User);

  let bansCancelled = $state(0);
  // A new instance after Cancel, since a form keeps its errors.
  const banForm = $derived(banUser.for(`${id}:${bansCancelled}`));
  const roleForm = $derived(setUserRole.for(id));

  async function run(action: () => Promise<unknown>, success: string) {
    try {
      await action();
      toast.success(success);
      return true;
    } catch (error) {
      toast.error(errorMessage(error, "Something went wrong. Please try again."));
      return false;
    }
  }

  const providerLabels: Record<string, string> = { discord: "Discord", "mc-id": "MC-ID", patreon: "Patreon" };
</script>

<PageHeader title={user.name}>
  {#snippet media()}
    <Avatar.Root class="size-14">
      {#if user.image}<Avatar.Image src={user.image} alt="" />{/if}
      <Avatar.Fallback>{user.name.slice(0, 2).toUpperCase()}</Avatar.Fallback>
    </Avatar.Root>
  {/snippet}
  {#snippet badges()}
    {#if user.role !== UserRole.User}<Badge variant="outline">{roleLabels[user.role]}</Badge>{/if}
  {/snippet}
  {#snippet description()}
    Discord ID <span class="font-mono">{user.discordId}</span> · Joined {formatDate(user.createdAt)}
  {/snippet}
  {#snippet actions()}
    {#if can.setRole}
      <Button
        variant="outline"
        onclick={() => {
          role = user.role;
          roleOpen = true;
        }}>
        <ShieldIcon data-icon="inline-start" />Change role
      </Button>
    {/if}
    {#if can.revoke}
      <Button variant="outline" onclick={() => (revokeOpen = true)}>
        <LogOutIcon data-icon="inline-start" />Sign out everywhere
      </Button>
    {/if}
    {#if can.ban && user.banned}
      <Button
        variant="outline"
        onclick={() => {
          unbanNote = "";
          unbanOpen = true;
        }}>
        <UserCheckIcon data-icon="inline-start" />Unban
      </Button>
    {:else if can.ban}
      <Button
        variant="destructive"
        onclick={() => {
          banOpen = true;
        }}>
        <BanIcon data-icon="inline-start" />Ban
      </Button>
    {/if}
    {#if !Object.values(can).some(Boolean)}
      <p class="text-sm text-muted-foreground">
        {#if user.id === staff.user.id}
          This is your own account. Someone above your rank has to make changes.
        {:else if detail.outranked}
          Your role can view users, not change them.
        {:else}
          Only staff above this user’s rank can make changes.
        {/if}
      </p>
    {/if}
  {/snippet}
</PageHeader>

{#if user.banned}
  {const ban = $derived(detail.history?.find(({ action }) => action === "user.ban" || action === "user.ban_evasion"))}
  <Alert.Root
    variant="destructive"
    role="region"
    aria-label="Ban"
    class="rounded-xl border-status-bad/40 bg-status-bad/15 text-status-bad">
    <BanIcon aria-hidden="true" />
    <Alert.Title>
      {user.banExpires ? `Banned until ${formatDateTime(user.banExpires)}` : "Banned permanently"}
    </Alert.Title>
    <Alert.Description class="wrap-anywhere text-foreground!">
      <p>{user.banReason || "No reason given."}</p>
      {#if ban}<p class="text-muted-foreground">By {auditActor(ban)} on {formatDateTime(ban.createdAt)}</p>{/if}
    </Alert.Description>
  </Alert.Root>
{/if}

<!-- eslint-disable svelte/no-navigation-without-resolve -- Resolved in links.ts. -->
<div class="grid items-start gap-4 lg:grid-cols-2">
  <div class="flex min-w-0 flex-col gap-4">
    <Panel title="API access">
      {#if detail.requests.length}
        <ul class="flex flex-col divide-y text-sm">
          {#each detail.requests as request (request.id)}
            <li class="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
              <div class="min-w-0">
                <a
                  class="font-medium wrap-anywhere underline-offset-4 hover:underline"
                  href={accessRequestHref(request.id)}>
                  {request.name}
                </a>
                <p class="text-xs text-muted-foreground">
                  Requested {formatDate(request.createdAt)}
                  {#if request.keyId}
                    ·
                    <a class="font-mono underline underline-offset-4" href={keyHref(request.keyId)}>
                      {request.keyStart}…
                    </a>
                  {/if}
                </p>
              </div>
              <StatusBadge status={request.status} />
            </li>
          {/each}
        </ul>
      {:else}
        <p class="text-sm text-muted-foreground">Never requested API access.</p>
      {/if}
      {#if detail.rateLimits.length}
        <div class="flex flex-col gap-3 border-t pt-4 text-sm">
          <h3 class="font-medium">Rate limit requests</h3>
          <ul class="flex flex-col gap-2">
            {#each detail.rateLimits as request (request.id)}
              <li class="flex items-center justify-between gap-4">
                <a class="tabular-nums underline-offset-4 hover:underline" href={rateLimitRequestHref(request.id)}>
                  {formatNumber(request.requestedMax)} requests
                  <span class="text-muted-foreground">· {formatDate(request.createdAt)}</span>
                </a>
                <StatusBadge status={request.status} />
              </li>
            {/each}
          </ul>
        </div>
      {/if}
    </Panel>

    <Panel title="Account">
      <dl class="flex flex-col gap-2 text-sm">
        {#each detail.accounts as linked (linked.providerId + linked.accountId)}
          <Fact label={providerLabels[linked.providerId] ?? linked.providerId}>
            Linked {formatDate(linked.createdAt)}
          </Fact>
        {/each}
        <Fact label="Minecraft">
          {#each detail.minecraft as minecraft (minecraft.uuid)}
            <Badge variant="outline">{minecraft.username}{minecraft.primary ? " (primary)" : ""}</Badge>
          {:else}
            None linked
          {/each}
        </Fact>
        <Fact label="Patreon tier">
          {#if detail.membership}
            Level {detail.membership.entitlementLevel} · {detail.membership.patronStatus ?? "unknown status"}
          {:else}
            None
          {/if}
        </Fact>
        <div class="flex items-center gap-3">
          <dt><Label for="developer-mode" class="font-bold text-muted-foreground">Developer mode:</Label></dt>
          <dd>
            <Switch
              id="developer-mode"
              disabled={!can.edit}
              bind:checked={
                () => user.developerMode,
                (enabled) =>
                  !setDeveloperMode.pending &&
                  run(
                    () => setDeveloperMode({ userId: id, enabled }),
                    enabled ? "Developer mode turned on." : "Developer mode turned off."
                  )
              } />
          </dd>
        </div>
      </dl>
    </Panel>

    <Panel title="Sessions">
      {#if detail.sessions.length}
        <ul class="flex flex-col divide-y text-sm">
          {#each detail.sessions as session (session.id)}
            <li class="py-2.5 first:pt-0 last:pb-0">
              <p>
                {sessionDevice(session.userAgent).name}
                {#if session.impersonated}<Badge variant="outline">Impersonated</Badge>{/if}
              </p>
              <p class="text-xs text-muted-foreground">
                Signed in {formatDate(session.createdAt)} · expires {formatDate(session.expiresAt)}
              </p>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="text-sm text-muted-foreground">Not signed in anywhere.</p>
      {/if}
    </Panel>
  </div>

  {#if detail.history}
    <Panel title="Staff history" description="The last 20 staff actions on this user.">
      <AuditList entries={detail.history} />
    </Panel>
  {/if}
</div>
<!-- eslint-enable svelte/no-navigation-without-resolve -->

<Dialog.Root bind:open={unbanOpen}>
  <Dialog.Content class="max-h-[calc(100svh-2rem)] overflow-y-auto" onCloseAutoFocus={restoreFocus}>
    <form
      class="flex flex-col gap-6"
      onsubmit={async (event) => {
        event.preventDefault();
        if (await run(() => unbanUser({ userId: id, note: unbanNote }), `${user.name} was unbanned.`))
          unbanOpen = false;
      }}>
      <Dialog.Header>
        <Dialog.Title>Unban {user.name}?</Dialog.Title>
        <Dialog.Description>
          They can sign in again right away. API keys the ban disabled stay off until you enable them, or until a new
          access request is approved.
        </Dialog.Description>
      </Dialog.Header>
      <Field.Field>
        <Field.FieldLabel for="unban-note">Staff note (optional)</Field.FieldLabel>
        <Textarea id="unban-note" bind:value={unbanNote} rows={3} maxlength={1000} />
        <Field.FieldDescription>Saved in the audit log. The user can’t see it.</Field.FieldDescription>
      </Field.Field>
      <Dialog.Footer>
        <Button type="button" variant="outline" onclick={() => (unbanOpen = false)}>Cancel</Button>
        <ActionButton type="submit" busy={!!unbanUser.pending}>Unban user</ActionButton>
      </Dialog.Footer>
    </form>
  </Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={banOpen}>
  <Dialog.Content class="max-h-[calc(100svh-2rem)] overflow-y-auto" onCloseAutoFocus={restoreFocus}>
    <form
      class="flex flex-col gap-6"
      {...banForm.enhance(async ({ submit }) => {
        try {
          if (await submit()) {
            banOpen = false;
            banForm.fields.reason.set("");
            banDuration = "7d";
            toast.success(`${user.name} was banned.`);
          } else await focusInvalid();
        } catch (error) {
          toast.error(errorMessage(error, "Unable to ban this user. Please try again."));
        }
      })}>
      <Dialog.Header>
        <Dialog.Title>Ban {user.name}?</Dialog.Title>
        <Dialog.Description>
          They’re signed out everywhere, can’t sign in, and their API keys are disabled.
        </Dialog.Description>
      </Dialog.Header>
      <input {...banForm.fields.userId.as("hidden", id)} />
      <Field.FieldGroup>
        <Field.Field data-invalid={!!banForm.fields.duration.issues()}>
          <Field.FieldLabel for="ban-duration">Duration</Field.FieldLabel>
          <Select.Root type="single" name={banForm.fields.duration.as("select").name} bind:value={banDuration}>
            <Select.Trigger id="ban-duration" class="w-full">{BAN_DURATIONS[banDuration].label}</Select.Trigger>
            <Select.Content>
              {#each Object.entries(BAN_DURATIONS) as [value, duration] (value)}
                <Select.Item {value} label={duration.label}>{duration.label}</Select.Item>
              {/each}
            </Select.Content>
          </Select.Root>
          <Field.FieldError errors={banForm.fields.duration.issues()} />
        </Field.Field>
        <Field.Field data-invalid={!!banForm.fields.reason.issues()}>
          <Field.FieldLabel for="ban-reason">Reason</Field.FieldLabel>
          <Textarea
            id="ban-reason"
            {...banForm.fields.reason.as("text")}
            aria-describedby="ban-reason-error"
            rows={3}
            maxlength={500}
            required />
          <Field.FieldDescription>Shown to the user when they try to sign in.</Field.FieldDescription>
          <div id="ban-reason-error"><Field.FieldError errors={banForm.fields.reason.issues()} /></div>
        </Field.Field>
        <Field.FieldError errors={banForm.fields.allIssues()?.filter(({ path }) => path.length === 0)} />
      </Field.FieldGroup>
      <Dialog.Footer>
        <Button
          type="button"
          variant="outline"
          onclick={() => {
            banOpen = false;
            bansCancelled++;
            banDuration = "7d";
          }}>
          Cancel
        </Button>
        <ActionButton type="submit" variant="destructive" busy={!!banForm.pending}>Ban user</ActionButton>
      </Dialog.Footer>
    </form>
  </Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={roleOpen}>
  <Dialog.Content class="max-h-[calc(100svh-2rem)] overflow-y-auto">
    <form
      class="flex flex-col gap-6"
      {...roleForm.enhance(async ({ submit }) => {
        try {
          if (await submit()) {
            roleOpen = false;
            toast.success("Role updated.");
          }
        } catch (error) {
          toast.error(errorMessage(error, "Unable to change the role. Please try again."));
        }
      })}>
      <Dialog.Header>
        <Dialog.Title>Change {user.name}’s role</Dialog.Title>
        <Dialog.Description>
          You can assign roles below your own. Admins are added directly in the database.
        </Dialog.Description>
      </Dialog.Header>
      <input {...roleForm.fields.userId.as("hidden", id)} />
      <Field.Field data-invalid={!!roleForm.fields.role.issues()}>
        <Field.FieldLabel for="user-role">Role</Field.FieldLabel>
        <Select.Root type="single" name={roleForm.fields.role.as("select").name} bind:value={role}>
          <Select.Trigger id="user-role" class="w-full">{roleLabels[role]}</Select.Trigger>
          <Select.Content>
            {#each assignableRoles as option (option)}
              <Select.Item value={option} label={roleLabels[option]}>{roleLabels[option]}</Select.Item>
            {/each}
          </Select.Content>
        </Select.Root>
        <Field.FieldError errors={roleForm.fields.role.issues()} />
      </Field.Field>
      <Field.FieldError errors={roleForm.fields.allIssues()?.filter(({ path }) => path.length === 0)} />
      <Dialog.Footer>
        <Button type="button" variant="outline" onclick={() => (roleOpen = false)}>Cancel</Button>
        <ActionButton type="submit" busy={!!roleForm.pending} blocked={role === user.role}>Save role</ActionButton>
      </Dialog.Footer>
    </form>
  </Dialog.Content>
</Dialog.Root>

<AlertDialog.Root bind:open={revokeOpen}>
  <AlertDialog.Content>
    <AlertDialog.Header>
      <AlertDialog.Title>Sign {user.name} out everywhere?</AlertDialog.Title>
      <AlertDialog.Description>
        All of their sessions end immediately. They can sign in again unless they’re banned.
      </AlertDialog.Description>
    </AlertDialog.Header>
    <AlertDialog.Footer>
      <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
      <AlertDialog.Action
        onclick={() => {
          revokeOpen = false;
          void run(() => revokeUserSessions(id), "Signed out of all sessions.");
        }}>
        Sign out everywhere
      </AlertDialog.Action>
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>
