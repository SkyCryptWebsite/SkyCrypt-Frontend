<script lang="ts">
  import { resolve } from "$app/paths";
  import * as Alert from "$ui/alert";
  import * as AlertDialog from "$ui/alert-dialog";
  import { Button } from "$ui/button";
  import * as Dialog from "$ui/dialog";
  import * as Empty from "$ui/empty";
  import { Input } from "$ui/input";
  import * as Item from "$ui/item";
  import CopyIcon from "@lucide/svelte/icons/copy";
  import { toast } from "svelte-sonner";
  import ActionButton from "#lib/components/dashboard/ActionButton.svelte";
  import { restoreFocus } from "#lib/components/dashboard/focus";
  import { formatDate, formatDateTime } from "#lib/components/dashboard/format";
  import LinkAccount from "#lib/components/dashboard/LinkAccount.svelte";
  import { API_USE_CASES } from "#lib/shared/constants/developer";
  import { errorMessage } from "#lib/shared/error-message";
  import { getDashboard } from "../dashboard.remote";
  import GlassCard from "../glass-card.svelte";
  import ApiKeyRequestForm from "./api-key-request-form.svelte";
  import {
    deleteApiKey,
    generateApiKey,
    getApiAccess,
    regenerateApiKey,
    withdrawApiKeyRequest
  } from "./developer.remote";
  import RateLimitRequest from "./rate-limit-request.svelte";

  const access = $derived(await getApiAccess());
  const request = $derived(access.request);
  const mcIdLinked = $derived((await getDashboard()).accounts.some((account) => account.providerId === "mc-id"));
  const canReapply = $derived(!access.reapplyAt || new Date(access.reapplyAt) <= new Date());
  let revealedKey = $state<string | null>(null);
  let copied = $state(false);
  let confirmOpen = $state(false);
  let confirming = $state<"delete" | "regenerate" | "withdraw">("delete");
  const keyBusy = $derived(!!deleteApiKey.pending || !!regenerateApiKey.pending);

  const confirmations = {
    withdraw: {
      title: "Withdraw your request?",
      description: "We’ll delete it without reviewing it. You can send a new one at any time.",
      action: "Withdraw request",
      run: () => run(withdrawApiKeyRequest, "Request withdrawn.", "Unable to withdraw your request.")
    },
    delete: {
      title: "Delete your API key?",
      description: "Apps that use it stop working right away. You can generate a new one without asking again.",
      action: "Delete key",
      run: () => run(deleteApiKey, "API key deleted.", "Unable to delete your API key.")
    },
    regenerate: {
      title: "Replace your API key?",
      description: "Your current key stops working right away, so have your app ready for the new one.",
      action: "Replace key",
      run: async () => {
        copied = false;
        revealedKey = (await run(regenerateApiKey, "API key replaced.", "Unable to replace your API key.")) ?? null;
      }
    }
  };
  const confirmation = $derived(confirmations[confirming]);

  function confirm(kind: typeof confirming) {
    confirming = kind;
    confirmOpen = true;
  }

  async function run<T>(action: () => Promise<T>, success: string, failure: string) {
    try {
      const result = await action();
      toast.success(success);
      return result;
    } catch (error) {
      toast.error(errorMessage(error, failure));
    }
  }

  async function generate() {
    copied = false;
    revealedKey = (await run(generateApiKey, "API key generated.", "Unable to generate an API key.")) ?? null;
  }

  async function copyKey() {
    if (!revealedKey) return;
    try {
      await navigator.clipboard.writeText(revealedKey);
      copied = true;
      toast.success("API key copied.");
    } catch {
      toast.error("Unable to copy. Select the key and copy it yourself.");
    }
  }

  /** The key can't be shown again, so a stray click or Escape must not lose it. */
  function keepUncopiedKey(event: Event) {
    if (!copied) event.preventDefault();
  }
</script>

{#snippet reviewNote(note: string)}
  <Alert.Root role="note" class="bg-transparent">
    <Alert.Title>Note from SkyCrypt</Alert.Title>
    <Alert.Description class="wrap-anywhere whitespace-pre-line">{note}</Alert.Description>
  </Alert.Root>
{/snippet}

{#if request?.status === "pending"}
  <GlassCard
    title="Your request is in review"
    description="We read every request ourselves. The answer will show up here.">
    <Item.Root variant="outline" size="sm">
      <Item.Content class="min-w-0">
        <Item.Title>{request.name}</Item.Title>
        <Item.Description class="line-clamp-none">
          {API_USE_CASES.find(({ value }) => value === request.useCase)?.label ?? request.useCase} · Sent
          {formatDate(request.createdAt)}
        </Item.Description>
        <p class="text-sm wrap-anywhere whitespace-pre-line text-muted-foreground">{request.description}</p>
        <p class="text-sm wrap-anywhere text-muted-foreground">{request.url}</p>
        {#if request.proof}
          <p class="text-sm wrap-anywhere whitespace-pre-line text-muted-foreground">To show us: {request.proof}</p>
        {/if}
        {#if request.keyLocation}
          <p class="text-sm wrap-anywhere whitespace-pre-line text-muted-foreground">Key kept: {request.keyLocation}</p>
        {/if}
      </Item.Content>
    </Item.Root>
    <ActionButton
      variant="outline"
      class="w-fit"
      busy={!!withdrawApiKeyRequest.pending}
      onclick={() => confirm("withdraw")}>
      Withdraw request
    </ActionButton>
  </GlassCard>
{:else if request?.status === "approved" && access.key}
  <GlassCard title={request.name}>
    {#if request.reviewNote}{@render reviewNote(request.reviewNote)}{/if}
    <Item.Root variant="outline" size="sm">
      <Item.Content class="min-w-0">
        <Item.Title><code class="font-mono">{access.key.start}…</code></Item.Title>
        <Item.Description class="line-clamp-none tabular-nums">
          Created {formatDate(access.key.createdAt)} ·
          {access.key.lastRequest ? `Last used ${formatDate(access.key.lastRequest)}` : "Never used"}
        </Item.Description>
      </Item.Content>
      <Item.Actions class="flex-wrap max-sm:w-full">
        <ActionButton
          variant="outline"
          busy={!!regenerateApiKey.pending}
          blocked={keyBusy}
          onclick={() => confirm("regenerate")}>
          Replace key
        </ActionButton>
        <ActionButton
          variant="destructive"
          busy={!!deleteApiKey.pending}
          blocked={keyBusy}
          onclick={() => confirm("delete")}>
          Delete key
        </ActionButton>
      </Item.Actions>
    </Item.Root>
    <RateLimitRequest {access} />
  </GlassCard>
{:else if request?.status === "approved"}
  <GlassCard title="Your request was approved">
    {#if request.reviewNote}{@render reviewNote(request.reviewNote)}{/if}
    <p class="text-sm text-muted-foreground">
      Generate the key for {request.name} when you’re ready to store it. We show it once.
    </p>
    <ActionButton class="w-fit" busy={!!generateApiKey.pending} onclick={generate}>
      {generateApiKey.pending ? "Generating…" : "Generate API key"}
    </ActionButton>
  </GlassCard>
{:else}
  {#if request?.status === "denied"}
    <Alert.Root
      role="note"
      variant="destructive"
      class="*:data-[slot=alert-description]:text-foreground standard:glass standard:bg-transparent">
      <Alert.Title>Your request for “{request.name}” was denied</Alert.Title>
      <Alert.Description>
        {#if request.reviewNote}<p class="wrap-anywhere whitespace-pre-line">{request.reviewNote}</p>{/if}
        {#if access.reapplyAt && !canReapply}
          <p>You can send a new request after {formatDateTime(access.reapplyAt)}.</p>
        {/if}
      </Alert.Description>
    </Alert.Root>
  {:else if request?.status === "revoked"}
    <Alert.Root
      role="note"
      variant="destructive"
      class="*:data-[slot=alert-description]:text-foreground standard:glass standard:bg-transparent">
      <Alert.Title>
        {#if access.key}
          Your API key <code class="font-mono">{access.key.start}…</code> was disabled
        {:else}
          Your API access was revoked
        {/if}
      </Alert.Title>
      <Alert.Description>
        {#if request.reviewNote}<p class="wrap-anywhere whitespace-pre-line">{request.reviewNote}</p>{/if}
        <p>You can request a new key below.</p>
      </Alert.Description>
    </Alert.Root>
  {/if}
  {#if !access.minecraftLinked}
    <GlassCard title="Request an API key">
      <Empty.Root class="border">
        <Empty.Header>
          <Empty.Title>Link a Minecraft account first</Empty.Title>
          <Empty.Description>We only give keys to people who’ve shown which player they are.</Empty.Description>
        </Empty.Header>
        <Empty.Content>
          {#if mcIdLinked}
            <Button href={resolve("dashboard")}>Sync your accounts</Button>
          {:else}
            <LinkAccount provider="mc-id" variant="default" callbackURL="/(protected)/dashboard/developer" />
          {/if}
        </Empty.Content>
      </Empty.Root>
    </GlassCard>
  {:else if canReapply}
    <GlassCard
      title="Request an API key"
      description="Tell us about your project. We read every request ourselves, and each person can have one key.">
      <ApiKeyRequestForm />
    </GlassCard>
  {/if}
{/if}

<AlertDialog.Root bind:open={confirmOpen}>
  <AlertDialog.Content class="standard:glass standard:bg-transparent">
    <AlertDialog.Header>
      <AlertDialog.Title>{confirmation.title}</AlertDialog.Title>
      <AlertDialog.Description>{confirmation.description}</AlertDialog.Description>
    </AlertDialog.Header>
    <AlertDialog.Footer>
      <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
      <AlertDialog.Action
        variant="destructive"
        onclick={async () => {
          confirmOpen = false;
          await confirmation.run();
          restoreFocus();
        }}>
        {confirmation.action}
      </AlertDialog.Action>
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>

<Dialog.Root
  open={revealedKey !== null}
  onOpenChange={(open) => {
    if (open) return;
    revealedKey = null;
    restoreFocus();
  }}>
  <Dialog.Content
    class="standard:glass standard:bg-transparent"
    showCloseButton={copied}
    onEscapeKeydown={keepUncopiedKey}
    onInteractOutside={keepUncopiedKey}>
    <Dialog.Header>
      <Dialog.Title>Save your API key</Dialog.Title>
      <Dialog.Description>
        Copy it now and keep it secret, because we can’t show it again. The API docs explain how to send it.
      </Dialog.Description>
    </Dialog.Header>
    <div class="flex gap-2">
      <Input
        readonly
        value={revealedKey}
        aria-label="Your API key"
        class="font-mono"
        onfocus={(event) => event.currentTarget.select()} />
      <Button variant="outline" size="icon" aria-label="Copy API key" onclick={copyKey}><CopyIcon /></Button>
    </div>
    <Dialog.Footer>
      <Button
        onclick={() => {
          revealedKey = null;
          restoreFocus();
        }}>
        I’ve saved my key
      </Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
