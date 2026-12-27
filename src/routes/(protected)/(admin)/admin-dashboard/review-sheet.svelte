<script lang="ts">
  import { afterNavigate } from "$app/navigation";
  import type { RemoteForm, RemoteQueryUpdate } from "$app/server";
  import * as Alert from "$ui/alert";
  import { Button } from "$ui/button";
  import * as Sheet from "$ui/sheet";
  import ChevronLeftIcon from "@lucide/svelte/icons/chevron-left";
  import ChevronRightIcon from "@lucide/svelte/icons/chevron-right";
  import { tick, type Snippet } from "svelte";
  import type { z } from "zod";
  import { formatDateTime } from "#lib/components/dashboard/format";
  import type { reviewSchema } from "#lib/shared/admin";
  import ReviewForm from "./review-form.svelte";
  import StatusBadge from "./status-badge.svelte";

  type Request = {
    id: string;
    status: "pending" | "approved" | "denied" | "revoked";
    createdAt: Date;
    reviewedAt: Date | null;
    reviewerName: string | null;
    reviewNote: string | null;
    reviewBlock: string | null;
  };

  type Props = {
    /** From the URL; empty when closed. */
    id: string;
    /** `null` when the link points to a request that's gone. */
    request: Request | null;
    title: string;
    /** The visible list, for stepping through it. */
    rows: Request[];
    form: (id: string) => Omit<RemoteForm<z.input<typeof reviewSchema>, void>, "for">;
    updates: RemoteQueryUpdate[];
    reasons: readonly string[];
    /** Why this request can only be denied. */
    approveBlock?: string | null;
    /** Shown instead of the title when `request` is `null`. */
    missing?: { title: string; description: string };
    noteHelp?: string;
    onSelect: (id: string, options?: { replace: boolean }) => void;
    /** Reloads the open request and the list after the server refused a review. */
    refresh: () => void;
    children: Snippet;
  };

  let {
    id,
    request,
    title,
    rows,
    form,
    updates,
    reasons,
    approveBlock = null,
    missing = { title: "Request not found", description: "The user may have withdrawn it." },
    noteHelp,
    onSelect,
    refresh,
    children
  }: Props = $props();

  let heading = $state<HTMLElement | null>(null);
  const index = $derived(rows.findIndex((row) => row.id === id));

  // Outlives `id`, which is already empty by the time the panel has closed.
  let shown = "";
  $effect(() => {
    if (id) shown = id;
  });

  // Whether the entry before this one is the list the request was opened from, so closing can return to it.
  let openedFromList = false;
  afterNavigate(({ from, to }) => {
    if (!from || from.url.searchParams.has("request")) return;
    openedFromList = from.url.pathname === to?.url.pathname && to.url.searchParams.has("request");
  });

  function close() {
    if (openedFromList) history.back();
    else onSelect("", { replace: true });
  }

  async function step(to: string) {
    if (!to) {
      close();
      return;
    }
    onSelect(to, { replace: true });
    await tick();
    heading?.focus();
  }

  /** The next request this staff member can review, continuing down the list and then from the top. */
  const next = $derived(
    [...rows.slice(index + 1), ...rows.slice(0, Math.max(index, 0))].find(
      (row) => row.status === "pending" && !row.reviewBlock && row.id !== id
    )?.id ?? ""
  );
  const advance = $derived.by(() => {
    const from = id;
    const target = next;
    // The panel can be closed or show another request by the time the decision is saved.
    return () => (id === from ? step(target) : undefined);
  });
</script>

<Sheet.Root
  open={!!id}
  onOpenChange={(open) => {
    if (!open) close();
  }}>
  <Sheet.Content
    class="gap-0 overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-lg"
    onOpenAutoFocus={(event) => {
      event.preventDefault();
      heading?.focus();
    }}
    onCloseAutoFocus={(event) => {
      event.preventDefault();
      // The row may have left the list after a review.
      (document.getElementById(`request-${shown}`) ?? document.getElementById("page-title"))?.focus();
    }}>
    <Sheet.Header class="gap-2 border-b p-4 pe-14 sm:px-6 sm:pe-14">
      <div class="flex flex-wrap items-center gap-2">
        <Sheet.Title bind:ref={heading} tabindex={-1} class="wrap-anywhere outline-none">
          {request ? title : missing.title}
        </Sheet.Title>
        {#if request}<StatusBadge status={request.status} />{/if}
      </div>
      <Sheet.Description>
        {#if request}
          Submitted {formatDateTime(request.createdAt)}
        {:else}
          {missing.description}
        {/if}
      </Sheet.Description>
      {#if index >= 0 && rows.length > 1}
        <div class="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Previous request"
            disabled={index === 0}
            onclick={() => step(rows[index - 1].id)}>
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Next request"
            disabled={index === rows.length - 1}
            onclick={() => step(rows[index + 1].id)}>
            <ChevronRightIcon />
          </Button>
          <span class="text-sm text-muted-foreground tabular-nums">{index + 1} of {rows.length}</span>
        </div>
      {/if}
    </Sheet.Header>
    {#if request}
      <div class="flex flex-col gap-6 p-4 sm:p-6">
        {#key request.id}
          {@render children()}
          {#if request.reviewedAt}
            <section class="flex flex-col gap-2 rounded-xl border p-4 text-sm">
              <h3 class="font-medium">
                Reviewed by {request.reviewerName ?? "a deleted user"}
                <span class="font-normal text-muted-foreground">· {formatDateTime(request.reviewedAt)}</span>
              </h3>
              <p class="wrap-anywhere whitespace-pre-line text-muted-foreground">
                {request.reviewNote ?? "No note to the user."}
              </p>
            </section>
          {/if}
          {#if request.status === "pending"}
            <section class="flex flex-col gap-3 border-t pt-6" aria-label="Review">
              {#if request.reviewBlock}
                <Alert.Root role="note"><Alert.Description>{request.reviewBlock}</Alert.Description></Alert.Root>
              {:else}
                <ReviewForm
                  form={form(request.id)}
                  id={request.id}
                  name={title}
                  {reasons}
                  {updates}
                  {approveBlock}
                  {noteHelp}
                  onReviewed={advance}
                  onRefused={refresh} />
              {/if}
            </section>
          {/if}
        {/key}
      </div>
    {/if}
  </Sheet.Content>
</Sheet.Root>
