<script lang="ts" module>
  export type KeyAction = {
    kind: "enable" | "disable" | "limit" | "delete";
    key: { id: string; start: string | null; rateLimitMax: number | null; rateLimitTimeWindow: number | null };
    ownerName: string;
  };
</script>

<script lang="ts">
  import type { RemoteQueryUpdate } from "$app/server";
  import * as Dialog from "$ui/dialog";
  import * as Field from "$ui/field";
  import { Input } from "$ui/input";
  import { Textarea } from "$ui/textarea";
  import { toast } from "svelte-sonner";
  import ActionButton from "#lib/components/dashboard/ActionButton.svelte";
  import { restoreFocus } from "#lib/components/dashboard/focus";
  import { formatMinutes } from "#lib/components/dashboard/format";
  import { errorMessage } from "#lib/shared/error-message";
  import { deleteApiKey, setApiKeyEnabled, setApiKeyRateLimit } from "./api-keys.remote";

  type Props = {
    action: KeyAction | null;
    /** Queries to refresh along with the change. */
    updates: RemoteQueryUpdate[];
    ondeleted?: () => unknown;
  };

  let { action = $bindable(), updates, ondeleted }: Props = $props();

  // Kept per key and action until it's done or cancelled, so Escape doesn't lose what was typed.
  const notes = $state<Record<string, string>>({});
  const limits = $state<Record<string, number>>({});
  const noteKey = $derived(action ? `${action.kind}:${action.key.id}` : "");
  const note = $derived(notes[noteKey] ?? "");
  // Writable, so each newly opened action starts without the last error.
  const limit = $derived(limits[noteKey] ?? action?.key.rateLimitMax ?? 300);
  let problem = $derived<string | null>((void action, null));
  let busy = $state(false);

  const copy = {
    enable: { title: "Enable this key?", submit: "Enable key", done: "Key enabled." },
    disable: { title: "Disable this key?", submit: "Disable key", done: "Key disabled." },
    limit: { title: "Set rate limit", submit: "Save limit", done: "Rate limit updated." },
    delete: { title: "Delete this key?", submit: "Delete key", done: "Key deleted." }
  } as const;

  function forget() {
    delete notes[noteKey];
    delete limits[noteKey];
  }

  async function confirm(event: SubmitEvent) {
    event.preventDefault();
    if (!action || busy) return;
    const { kind, key } = action;
    busy = true;
    problem = null;
    try {
      if (kind === "delete") {
        await deleteApiKey({ id: key.id, note });
        await ondeleted?.();
      } else if (kind === "limit") {
        await setApiKeyRateLimit({ id: key.id, max: limit, note }).updates(...updates);
      } else {
        await setApiKeyEnabled({ id: key.id, enabled: kind === "enable", note }).updates(...updates);
      }
      toast.success(copy[kind].done);
      forget();
      action = null;
    } catch (error) {
      problem = errorMessage(error, "Unable to update the key. Please try again.");
    } finally {
      busy = false;
    }
  }
</script>

<Dialog.Root
  bind:open={
    () => !!action,
    (open) => {
      if (!open && !busy) action = null;
    }
  }>
  <Dialog.Content class="max-h-[calc(100svh-2rem)] overflow-y-auto" onCloseAutoFocus={restoreFocus}>
    {#if action}
      <form class="flex flex-col gap-6" onsubmit={confirm}>
        <Dialog.Header>
          <Dialog.Title>{copy[action.kind].title}</Dialog.Title>
          <Dialog.Description>
            {#if action.kind === "limit"}
              Applies to <code class="font-mono">{action.key.start}…</code> immediately and to keys {action.ownerName}
              generates later. It also answers an open rate limit request.
            {:else if action.kind === "delete"}
              Apps using <code class="font-mono">{action.key.start}…</code> stop working, and {action.ownerName} has to
              request access again. This can’t be undone.
            {:else if action.kind === "disable"}
              Apps using <code class="font-mono">{action.key.start}…</code> stop working immediately.
              {action.ownerName} can request access again, which goes through review.
            {:else}
              <code class="font-mono">{action.key.start}…</code> starts working again right away.
            {/if}
          </Dialog.Description>
        </Dialog.Header>
        <Field.FieldGroup>
          {#if action.kind === "limit"}
            <Field.Field>
              <Field.FieldLabel for="key-limit">
                Requests per {formatMinutes(action.key.rateLimitTimeWindow ?? 300_000)}
              </Field.FieldLabel>
              <Input
                id="key-limit"
                type="number"
                min={1}
                max={1_000_000}
                step={1}
                required
                bind:value={() => limit, (value) => (limits[noteKey] = value)} />
            </Field.Field>
          {/if}
          <Field.Field>
            <Field.FieldLabel for="key-note">Staff note (optional)</Field.FieldLabel>
            <Textarea
              id="key-note"
              bind:value={() => note, (value) => (notes[noteKey] = value)}
              rows={3}
              maxlength={1000} />
            <Field.FieldDescription>Saved in the audit log. The owner can’t see it.</Field.FieldDescription>
          </Field.Field>
          {#if problem}<Field.FieldError errors={[{ message: problem }]} />{/if}
        </Field.FieldGroup>
        <Dialog.Footer>
          <ActionButton
            type="button"
            variant="outline"
            blocked={busy}
            onclick={() => {
              forget();
              action = null;
            }}>
            Cancel
          </ActionButton>
          <ActionButton
            type="submit"
            variant={action.kind === "disable" || action.kind === "delete" ? "destructive" : "default"}
            {busy}>
            {copy[action.kind].submit}
          </ActionButton>
        </Dialog.Footer>
      </form>
    {/if}
  </Dialog.Content>
</Dialog.Root>
