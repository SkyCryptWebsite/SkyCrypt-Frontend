<script lang="ts">
  import * as AlertDialog from "$ui/alert-dialog";
  import { Badge } from "$ui/badge";
  import { Button } from "$ui/button";
  import * as DropdownMenu from "$ui/dropdown-menu";
  import CircleMinusIcon from "@lucide/svelte/icons/circle-minus";
  import CirclePlusIcon from "@lucide/svelte/icons/circle-plus";
  import EllipsisIcon from "@lucide/svelte/icons/ellipsis";
  import PencilIcon from "@lucide/svelte/icons/pencil";
  import ReplyIcon from "@lucide/svelte/icons/reply";
  import TrashIcon from "@lucide/svelte/icons/trash-2";
  import { tick } from "svelte";
  import { toast } from "svelte-sonner";
  import ActionButton from "#lib/components/dashboard/ActionButton.svelte";
  import { formatAgo, formatLocalDateTime, formatNumber } from "#lib/components/dashboard/format";
  import PlayerHead from "#lib/components/misc/PlayerHead.svelte";
  import UserChip from "#lib/components/misc/UserChip.svelte";
  import type { CommentView } from "#lib/server/comments";
  import { REACTION_NAMES } from "#lib/shared/comments";
  import { deleteComment, editComment, react, removeComment, type getComments } from "#lib/shared/comments.remote";
  import { errorMessage } from "#lib/shared/error-message";
  import CommentForm from "./CommentForm.svelte";
  import Reactions from "./Reactions.svelte";
  import RemoveCommentDialog from "./RemoveCommentDialog.svelte";
  import { floating, quietButton } from "./styles";
  import type { CommentThread } from "./thread.svelte.js";
  import ThreadLine from "./ThreadLine.svelte";

  type Props = {
    comment: CommentView & { replyCount: number; folded: boolean };
    thread: CommentThread;
    signedIn: boolean;
    /** The line from the head to the replies: dotted when the answer is right below, at the same level. */
    line?: "solid" | "dotted";
    /** The list this comment came from, to reload after a change. */
    list: ReturnType<typeof getComments>;
    /** Whom this answers, or `null` when that comment isn't available. Left out for comments on the post itself. */
    replyTo?: string | null;
    /** What this answers, for replies too deep to indent further. */
    quote?: CommentView;
    /** Whether a dotted line already leads here from the quoted comment. */
    linked?: boolean;
    onReply: (text: string, id: string, closeForm: () => void) => Promise<unknown>;
    onSaved: (status: string) => void;
  };

  let { comment, thread, signedIn, line, list, replyTo, quote, linked = false, onReply, onSaved }: Props = $props();

  let mode = $state<"read" | "edit" | "reply">("read");
  let deleting = $state(false);
  let removing = $state(false);
  let busy = $state(false);
  let root = $state<HTMLElement | null>(null);
  let menu = $state<HTMLElement | null>(null);

  const name = $derived(comment.author?.minecraft?.username ?? comment.author?.name ?? "a deleted user");
  const answered = $derived(replyTo ?? "an unavailable comment");
  const label = $derived.by(() => {
    if (comment.status === "unavailable") return "Unavailable comment";
    const author = comment.byStaff ? `${name} (staff)` : name;
    return replyTo === undefined ? `Comment by ${author}` : `Reply by ${author} to ${answered}`;
  });
  const repliesOpen = $derived(!comment.folded && !thread.hidden.has(comment.id));
  const canEdit = $derived(comment.mine && comment.status === "approved");
  const createdAt = $derived(new Date(comment.createdAt));

  /** The form that had the focus is gone, so keyboard users would lose their place. */
  async function close() {
    mode = "read";
    await tick();
    (menu ?? root)?.focus();
  }

  async function confirmDelete() {
    busy = true;
    // The next element to focus, because this one is about to disappear.
    const heading = document.getElementById("comments-heading");
    try {
      await deleteComment(comment.id).updates(list);
      deleting = false;
      toast.success("Comment deleted.");
      heading?.focus();
    } catch (error) {
      toast.error(errorMessage(error, "Unable to delete your comment. Please try again."));
    } finally {
      busy = false;
    }
  }
</script>

<article
  bind:this={root}
  id="comment-{comment.id}"
  tabindex="-1"
  class="relative scroll-mt-20 outline-none target:rounded-xl target:bg-foreground/5 target:ring-8 target:ring-foreground/5 focus-visible:rounded-xl focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-ring focus-visible:outline-solid"
  aria-label={label}>
  {#snippet repliesToggle()}
    {#if comment.replyCount}
      <Button
        variant="ghost"
        class={[quietButton, "h-8 px-2.5 hit-area-y-1.5"]}
        aria-expanded={repliesOpen}
        onclick={() => thread.toggleReplies(comment)}>
        {#if repliesOpen}<CircleMinusIcon />{:else}<CirclePlusIcon />{/if}
        {repliesOpen ? "Hide" : "Show"}
        {formatNumber(comment.replyCount)}
        {comment.replyCount === 1 ? "reply" : "replies"}
      </Button>
    {/if}
  {/snippet}
  {#if line && repliesOpen}
    <!-- On phones the text needs this width, so there the line starts below the comment. -->
    <ThreadLine
      id={comment.id}
      {thread}
      dotted={line === "dotted"}
      class={[quote && !linked ? "top-14" : "top-8", "max-sm:hidden"]} />
  {/if}
  {#if quote}
    <!-- Phones have no room for the dotted line, so there every quote shows. -->
    <a
      href="#comment-{quote.id}"
      class={[
        "relative mb-1 flex h-5 items-center gap-1.5 ps-9 text-xs text-foreground/80 hit-area-t-3 hit-area-b-1 hover:text-foreground",
        linked && "sm:hidden"
      ]}>
      <span
        class="absolute start-3.25 top-2.25 h-3 w-4.5 rounded-ss-md border-s-2 border-t-2 border-foreground/30"
        aria-hidden="true"></span>
      <span class="sr-only">Replying to</span>
      {#if quote.status === "unavailable"}
        <span class="truncate">{answered}</span>
      {:else}
        <PlayerHead uuid={quote.author?.minecraft?.uuid} name={answered} />
        <span class="max-w-1/2 shrink-0 truncate font-semibold">{answered}</span>
        <span class="truncate">{quote.text}</span>
      {/if}
    </a>
  {/if}
  {#if comment.status === "unavailable"}
    <div class="flex flex-col items-start gap-1 sm:ps-9">
      <p class="flex min-h-7 items-center text-sm text-foreground/80">This comment isn’t available.</p>
      {@render repliesToggle()}
    </div>
  {:else}
    <div class="flex items-start gap-2 text-sm">
      <div class="flex min-h-8 min-w-0 flex-1 flex-wrap items-center gap-x-2">
        <UserChip profile={comment.author} size="md" class="max-w-full font-semibold text-foreground" />
        {#if comment.byStaff}<Badge class="bg-foreground text-background">Staff</Badge>{/if}
        <span class="shrink-0 text-xs text-foreground/80">
          <time datetime={createdAt.toISOString()} title={formatLocalDateTime(createdAt)}>
            {formatAgo(createdAt, { short: true })}
          </time>
          {#if comment.edited}· edited{/if}
        </span>
      </div>
      {#if comment.mine || (comment.canRemove && comment.status === "approved")}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger>
            {#snippet child({ props })}
              <Button
                {...props}
                bind:ref={menu}
                variant="ghost"
                size="icon-sm"
                class={[quietButton, "hit-area-1.5"]}
                aria-label="Options for {comment.mine ? 'your comment' : `the comment by ${name}`}">
                <EllipsisIcon />
              </Button>
            {/snippet}
          </DropdownMenu.Trigger>
          <DropdownMenu.Content align="end" class={[floating, "min-w-40"]}>
            {#if canEdit}
              <DropdownMenu.Item onSelect={() => (mode = "edit")}><PencilIcon />Edit</DropdownMenu.Item>
            {/if}
            {#if comment.mine}
              <DropdownMenu.Item variant="destructive" onSelect={() => (deleting = true)}>
                <TrashIcon />Delete
              </DropdownMenu.Item>
            {:else}
              <DropdownMenu.Item variant="destructive" onSelect={() => (removing = true)}>
                <TrashIcon />Remove
              </DropdownMenu.Item>
            {/if}
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      {/if}
    </div>

    <div class="flex flex-col gap-2 sm:ps-9">
      {#if mode === "edit"}
        <CommentForm
          label="Edit your comment"
          action="Save"
          initial={comment.text}
          focus
          onSubmit={async (text) => {
            const { status } = await editComment({ id: comment.id, text }).updates(list);
            await close();
            onSaved(status);
          }}
          onCancel={close} />
      {:else}
        <p class="max-w-[70ch] leading-relaxed wrap-anywhere whitespace-pre-line">{comment.text}</p>
      {/if}

      {#if comment.status === "pending"}
        <p class="text-sm text-foreground/80">
          Waiting for review. Only you can see this until our staff have checked it.
        </p>
      {:else if comment.status === "denied"}
        <div class="text-sm text-foreground/80">
          <p>Our staff removed this comment, so only you can see it.</p>
          {#if comment.reviewNote}<p class="wrap-anywhere whitespace-pre-line">Reason: {comment.reviewNote}</p>{/if}
        </div>
      {/if}

      {#if comment.status === "approved" && mode !== "edit"}
        <div class="flex flex-wrap items-center gap-1.5">
          <Reactions
            reactions={comment.reactions}
            options={REACTION_NAMES}
            size="sm"
            {signedIn}
            subject="the comment by {name}"
            onReact={async (reaction, on) =>
              thread.setReactions(list, comment.id, await react({ commentId: comment.id, reaction, on }))
            } />
          {#if signedIn}
            <Button
              variant="ghost"
              class={[quietButton, "h-8 px-2.5 hit-area-y-1.5"]}
              aria-expanded={mode === "reply"}
              onclick={() => (mode = mode === "reply" ? "read" : "reply")}>
              <ReplyIcon />Reply
            </Button>
          {/if}
          {@render repliesToggle()}
        </div>
      {:else}
        <div>{@render repliesToggle()}</div>
      {/if}
      {#if mode === "reply"}
        <CommentForm
          label="Reply to {name}"
          action="Post reply"
          focus
          onSubmit={(text) => onReply(text, comment.id, () => (mode = "read"))}
          onCancel={close} />
      {/if}
    </div>
  {/if}
</article>

{#if comment.mine}
  <AlertDialog.Root bind:open={deleting}>
    <AlertDialog.Content>
      <AlertDialog.Header>
        <AlertDialog.Title>Delete your comment?</AlertDialog.Title>
        <AlertDialog.Description>This can’t be undone. Replies from other people stay.</AlertDialog.Description>
      </AlertDialog.Header>
      <AlertDialog.Footer>
        <AlertDialog.Cancel disabled={busy}>Keep it</AlertDialog.Cancel>
        <ActionButton variant="destructive" {busy} onclick={confirmDelete}>Delete comment</ActionButton>
      </AlertDialog.Footer>
    </AlertDialog.Content>
  </AlertDialog.Root>
{:else if comment.canRemove}
  <RemoveCommentDialog
    bind:open={removing}
    onRemove={(note) => removeComment({ id: comment.id, note }).updates(list)} />
{/if}
