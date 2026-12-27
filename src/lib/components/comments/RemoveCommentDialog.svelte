<script lang="ts">
  import * as AlertDialog from "$ui/alert-dialog";
  import { Button } from "$ui/button";
  import * as Field from "$ui/field";
  import { Textarea } from "$ui/textarea";
  import { toast } from "svelte-sonner";
  import ActionButton from "#lib/components/dashboard/ActionButton.svelte";
  import { errorMessage } from "#lib/shared/error-message";
  import { COMMENT_REMOVAL_REASONS } from "#lib/shared/moderation";

  type Props = {
    open: boolean;
    onRemove: (note: string) => Promise<unknown>;
  };

  let { open = $bindable(), onRemove }: Props = $props();

  const id = $props.id();
  let note = $state("");
  let issue = $state("");
  let busy = $state(false);

  async function remove(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;
    if (!note.trim()) {
      issue = "Tell the author why.";
      document.getElementById(`${id}-note`)?.focus();
      return;
    }
    busy = true;
    try {
      await onRemove(note);
      open = false;
      note = "";
      toast.success("Comment removed.");
    } catch (error) {
      toast.error(errorMessage(error, "Unable to remove this comment. Please try again."));
    } finally {
      busy = false;
    }
  }
</script>

<AlertDialog.Root bind:open>
  <AlertDialog.Content class="glass glass-bg-popover">
    <form class="contents" onsubmit={remove}>
      <AlertDialog.Header>
        <AlertDialog.Title>Remove this comment?</AlertDialog.Title>
        <AlertDialog.Description>
          Nobody else can read it anymore. Its author still sees it, with your note. Replies stay.
        </AlertDialog.Description>
      </AlertDialog.Header>
      <Field.Field data-invalid={!!issue}>
        <Field.FieldLabel for="{id}-note">Note to the author</Field.FieldLabel>
        <Textarea
          id="{id}-note"
          bind:value={note}
          rows={3}
          maxlength={1000}
          readonly={busy}
          aria-invalid={!!issue}
          aria-describedby="{id}-issue"
          oninput={() => (issue = "")} />
        <div id="{id}-issue"><Field.FieldError errors={issue ? [{ message: issue }] : undefined} /></div>
        <div class="flex flex-wrap gap-2" role="group" aria-label="Common reasons">
          {#each COMMENT_REMOVAL_REASONS as reason (reason)}
            <Button
              variant="secondary"
              size="xs"
              class="h-auto shrink cursor-pointer rounded-xl px-3 py-1.5 text-start font-normal whitespace-normal"
              onclick={() => {
                if (busy || note.includes(reason)) return;
                note = note.trim() ? `${note.trim()}\n${reason}` : reason;
                issue = "";
              }}>
              {reason}
            </Button>
          {/each}
        </div>
      </Field.Field>
      <AlertDialog.Footer>
        <AlertDialog.Cancel disabled={busy}>Keep it</AlertDialog.Cancel>
        <ActionButton type="submit" variant="destructive" {busy}>Remove comment</ActionButton>
      </AlertDialog.Footer>
    </form>
  </AlertDialog.Content>
</AlertDialog.Root>
