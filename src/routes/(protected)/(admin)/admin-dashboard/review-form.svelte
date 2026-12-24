<script lang="ts" module>
  /** When the last decision was saved; the next request then takes its place, under the same pointer. */
  let decidedAt = -Infinity;
</script>

<script lang="ts">
  import type { RemoteForm, RemoteQueryUpdate } from "$app/server";
  import { Button } from "$ui/button";
  import * as Field from "$ui/field";
  import { Textarea } from "$ui/textarea";
  import CheckIcon from "@lucide/svelte/icons/check";
  import XIcon from "@lucide/svelte/icons/x";
  import { onMount, tick } from "svelte";
  import { toast } from "svelte-sonner";
  import type { z } from "zod";
  import ActionButton from "#lib/components/dashboard/ActionButton.svelte";
  import type { reviewSchema } from "#lib/shared/admin";
  import { errorMessage } from "#lib/shared/error-message";

  type Props = {
    /** A per-row instance from `.for(id)`, so notes don't leak between requests. */
    form: Omit<RemoteForm<z.input<typeof reviewSchema>, void>, "for">;
    id: string;
    /** Names the request in the confirmation. */
    name: string;
    /** Common reasons for a denial, to start the note from. */
    reasons: readonly string[];
    /** Queries to refresh in the same request, e.g. the list the request came from. */
    updates: RemoteQueryUpdate[];
    approveBlock: string | null;
    noteHelp?: string;
    onReviewed: () => void;
    /** The server refused, e.g. because someone else reviewed it first, so what's shown is outdated. */
    onRefused: () => void;
  };

  let {
    form,
    id,
    name,
    reasons,
    updates,
    approveBlock,
    noteHelp = "The user sees this. Required when you deny, because they can only apply again after three days.",
    onReviewed,
    onRefused
  }: Props = $props();
  const submitting = $derived(!!form.pending);
  // Unsent notes survive looking at other requests or at the user who asked.
  // svelte-ignore state_referenced_locally
  const draftKey = `admin-review-note:${id}`;
  let decision = $state<"approve" | "deny">("approve");

  /** Adds a common reason below what was typed already. */
  function addReason(reason: string) {
    const current = String(form.fields.note.value() ?? "").trim();
    if (current.includes(reason)) return;
    const note = current ? `${current}\n${reason}` : reason;
    form.fields.note.set(note);
    sessionStorage.setItem(draftKey, note);
  }

  onMount(() => {
    const draft = sessionStorage.getItem(draftKey);
    if (draft) form.fields.note.set(draft);
  });
</script>

<form
  class="flex flex-col gap-4"
  {...form.enhance(async ({ submit }) => {
    if (performance.now() - decidedAt < 700) return;
    const done = onReviewed;
    try {
      if (await submit().updates(...updates)) {
        decidedAt = performance.now();
        sessionStorage.removeItem(draftKey);
        toast.success(`${decision === "approve" ? "Approved" : "Denied"} ${name}.`);
        done();
        return;
      }
      const refusal = form.fields.allIssues()?.find(({ path }) => path.length === 0);
      if (refusal) {
        toast.error(refusal.message);
        onRefused();
        return;
      }
      await tick();
      document.getElementById(`review-note-${id}`)?.focus();
    } catch (error) {
      toast.error(errorMessage(error, "Unable to save the review. Please try again."));
    }
  })}>
  <input {...form.fields.id.as("hidden", id)} />
  <Field.Field data-invalid={!!form.fields.note.issues()}>
    <Field.FieldLabel for="review-note-{id}">Note to the user</Field.FieldLabel>
    <Textarea
      id="review-note-{id}"
      {...form.fields.note.as("text")}
      rows={4}
      maxlength={1000}
      readonly={submitting}
      aria-describedby="review-note-error-{id} review-note-help-{id}"
      oninput={(event) => sessionStorage.setItem(draftKey, event.currentTarget.value)} />
    <div id="review-note-error-{id}"><Field.FieldError errors={form.fields.note.issues()} /></div>
    <Field.FieldDescription id="review-note-help-{id}">
      {noteHelp}
    </Field.FieldDescription>
    <div class="flex flex-wrap gap-2" role="group" aria-label="Common reasons">
      {#each reasons as reason (reason)}
        <Button
          type="button"
          variant="secondary"
          size="xs"
          class="h-auto shrink rounded-xl px-3 py-1.5 text-start font-normal whitespace-normal"
          onclick={() => !submitting && addReason(reason)}>
          {reason}
        </Button>
      {/each}
    </div>
  </Field.Field>
  <Field.FieldError errors={form.fields.allIssues()?.filter(({ path }) => path.length === 0)} />
  {#if approveBlock}<p class="text-sm text-muted-foreground">{approveBlock}</p>{/if}
  <div class="sticky bottom-0 grid grid-cols-2 gap-2 bg-popover py-3">
    <ActionButton
      variant="destructive"
      size="lg"
      icon={XIcon}
      busy={submitting && decision === "deny"}
      blocked={submitting}
      {...form.fields.decision.as("submit", "deny")}
      onclick={() => (decision = "deny")}>
      Deny
    </ActionButton>
    <ActionButton
      size="lg"
      icon={CheckIcon}
      busy={submitting && decision === "approve"}
      blocked={submitting || !!approveBlock}
      {...form.fields.decision.as("submit", "approve")}
      onclick={() => (decision = "approve")}>
      Approve
    </ActionButton>
  </div>
</form>
