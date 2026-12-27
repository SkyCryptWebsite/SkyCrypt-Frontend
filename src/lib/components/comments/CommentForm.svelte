<script lang="ts">
  import * as Field from "$ui/field";
  import * as InputGroup from "$ui/input-group";
  import { onMount, type Snippet } from "svelte";
  import ActionButton from "#lib/components/dashboard/ActionButton.svelte";
  import { formatNumber } from "#lib/components/dashboard/format";
  import { commentText, MAX_COMMENT_LENGTH } from "#lib/shared/comments";
  import { errorMessage } from "#lib/shared/error-message";
  import { quietButton } from "./styles";

  type Props = {
    label: string;
    action: string;
    initial?: string;
    /** Takes the focus when it opens, for replies and edits. */
    focus?: boolean;
    /** Keeps the text when this rejects. */
    onSubmit: (text: string) => Promise<unknown>;
    onCancel?: () => void;
    /** A note next to the button, until the text gets close to the limit. */
    children?: Snippet;
  };

  let { label, action, initial = "", focus = false, onSubmit, onCancel, children }: Props = $props();

  const id = $props.id();
  // svelte-ignore state_referenced_locally
  let text = $state(initial);
  let issue = $state("");
  let busy = $state(false);
  let field = $state<HTMLTextAreaElement | null>(null);
  const left = $derived(MAX_COMMENT_LENGTH - text.length);

  onMount(() => {
    if (focus) field?.focus();
  });

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;
    const parsed = commentText.safeParse(text);
    issue = parsed.error?.issues[0]?.message ?? "";
    if (!parsed.success) {
      field?.focus();
      return;
    }
    busy = true;
    try {
      await onSubmit(parsed.data);
      text = "";
    } catch (error) {
      issue = errorMessage(error, "Your comment wasn’t saved. Please try again.");
    } finally {
      busy = false;
    }
  }
</script>

<form onsubmit={submit}>
  <Field.Field data-invalid={!!issue} class="gap-0">
    <InputGroup.Root
      class="border-border bg-foreground/5 has-data-[align=block-end]:rounded-xl has-data-[align=block-start]:rounded-xl">
      <InputGroup.Addon align="block-start" class="pb-0 text-foreground/80">
        <Field.FieldLabel for="{id}-text">{label}</Field.FieldLabel>
      </InputGroup.Addon>
      <InputGroup.Textarea
        id="{id}-text"
        class="w-full"
        bind:ref={field}
        bind:value={text}
        maxlength={MAX_COMMENT_LENGTH}
        readonly={busy}
        aria-invalid={!!issue}
        aria-describedby="{id}-issue {id}-note"
        oninput={() => (issue = "")} />
      <InputGroup.Addon align="block-end" class="cursor-default flex-wrap justify-end pt-0 text-foreground/80">
        <span id="{id}-note" class="me-auto text-xs font-normal tabular-nums select-text">
          {#if left <= 100}{formatNumber(left)} characters left{:else}{@render children?.()}{/if}
        </span>
        {#if onCancel}
          <ActionButton variant="ghost" size="sm" class={quietButton} blocked={busy} onclick={onCancel}>
            Cancel
          </ActionButton>
        {/if}
        <ActionButton type="submit" size="sm" class="cursor-pointer rounded-xl" {busy}>{action}</ActionButton>
      </InputGroup.Addon>
    </InputGroup.Root>
    <div id="{id}-issue" aria-live="polite" class="not-empty:mt-2">
      {#if issue}<Field.FieldError errors={[{ message: issue }]} />{/if}
    </div>
  </Field.Field>
</form>
