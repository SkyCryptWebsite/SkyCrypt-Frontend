<script lang="ts">
  import { resolve } from "$app/paths";
  import { Button } from "$ui/button";
  import * as Select from "$ui/select";
  import { toast } from "svelte-sonner";
  import { formatNumber } from "#lib/components/dashboard/format";
  import Pagination from "#lib/components/newsroom/Pagination.svelte";
  import { COMMENT_SORTS, MAX_INDENT, MORE_REPLIES } from "#lib/shared/comments";
  import { addComment } from "#lib/shared/comments.remote";
  import Comment from "./Comment.svelte";
  import CommentForm from "./CommentForm.svelte";
  import { signInHref } from "./sign-in";
  import { floating, quietButton } from "./styles";
  import type { CommentThread } from "./thread.svelte.js";
  import ThreadLine from "./ThreadLine.svelte";

  let { thread }: { thread: CommentThread } = $props();

  const list = $derived(thread.list);
  const data = $derived(await list);
  const loading = $derived($effect.pending() > 0);
  type Reply = (typeof data.comments)[number]["replies"][number];

  function announce(status: string) {
    if (status === "approved") toast.success("Comment posted.");
    else toast("Your comment is waiting for review.", { description: "Only you can see it until then." });
  }

  async function post(text: string, parentId?: string, closeForm?: () => void) {
    const { id, status, place } = await addComment({
      postId: thread.postId,
      parentId,
      text,
      sort: thread.sort
    }).updates(list);
    announce(status);
    closeForm?.();
    if (place) await thread.showComment(id, place);
  }

  /** Leaves out what is below a comment whose replies the reader hid. */
  function visible(replies: Reply[]) {
    let hiddenBelow = Infinity;
    return replies.filter(({ id, depth }) => {
      if (depth > hiddenBelow) return false;
      hiddenBelow = thread.hidden.has(id) ? depth : Infinity;
      return true;
    });
  }

  function lineBelow(reply: Reply, next?: Reply) {
    if (reply.depth < MAX_INDENT) return reply.replyCount ? "solid" : undefined;
    return next?.parentId === reply.id ? "dotted" : undefined;
  }
</script>

<div class="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t pt-6">
  <h2
    id="comments-heading"
    tabindex="-1"
    class="scroll-mt-20 rounded-sm text-xl font-semibold outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring focus-visible:outline-solid">
    {#if data.total}
      <span class="tabular-nums">{formatNumber(data.total)}</span>
      {data.total === 1 ? "comment" : "comments"}
    {:else}
      Comments
    {/if}
  </h2>
  {#if data.comments.length > 1}
    <div class="flex items-center gap-2 text-sm">
      <span class="text-foreground/80" aria-hidden="true">Sort by</span>
      <Select.Root type="single" bind:value={thread.sort}>
        <Select.Trigger
          class="cursor-pointer rounded-xl border-border bg-foreground/5 font-medium hover:bg-foreground/10"
          aria-label="Sort comments by">
          {COMMENT_SORTS[thread.sort]}
        </Select.Trigger>
        <Select.Content align="end" class={floating}>
          {#each Object.entries(COMMENT_SORTS) as [value, label] (value)}
            <Select.Item {value} {label} />
          {/each}
        </Select.Content>
      </Select.Root>
    </div>
  {/if}
</div>

{#if data.signedIn}
  <CommentForm label="Add a comment" action="Post comment" onSubmit={(text) => post(text)}>
    Write in English and follow our
    <a
      class="underline underline-offset-4 transition-colors hover:text-foreground"
      href="{resolve('/(pages)/terms-of-service')}#comments-and-reactions">
      comment rules
    </a>.
  </CommentForm>
{:else}
  <div class="flex flex-wrap items-center gap-3">
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- Resolved in sign-in.ts. -->
    <Button href={signInHref()} variant="outline">Sign in to comment</Button>
  </div>
{/if}

{#if data.comments.length}
  <ol
    class={[
      "flex flex-col gap-8 [--step:--spacing(5)] transition-opacity sm:[--step:--spacing(9)]",
      loading && "opacity-60"
    ]}
    aria-busy={loading}>
    {#each data.comments as comment (comment.id)}
      <li>
        <Comment
          {comment}
          line={comment.replies.length ? "solid" : undefined}
          {list}
          {thread}
          signedIn={data.signedIn}
          onSaved={announce}
          onReply={post} />
        {#if comment.replies.length && !thread.hidden.has(comment.id)}
          <ol aria-label="Replies">
            {const replies = $derived(visible(comment.replies))}
            {#each replies as reply, index (reply.id)}
              <li
                class="relative ps-(--indent) pt-4"
                style:--indent="calc(var(--step) * {Math.min(reply.depth, MAX_INDENT)})">
                {#each reply.path as id, level (id)}
                  <ThreadLine {id} {level} {thread} class="top-0" />
                {/each}
                <Comment
                  comment={reply}
                  line={lineBelow(reply, replies[index + 1])}
                  replyTo={reply.replyTo}
                  quote={reply.depth > MAX_INDENT ? replies.find(({ id }) => id === reply.parentId) : undefined}
                  linked={replies[index - 1]?.id === reply.parentId}
                  {list}
                  {thread}
                  signedIn={data.signedIn}
                  onSaved={announce}
                  onReply={post} />
              </li>
            {/each}
          </ol>
          {#if comment.repliesLeft}
            {const next = $derived(Math.min(comment.repliesLeft, MORE_REPLIES))}
            <Button
              variant="ghost"
              class={[quietButton, "ms-(--step) mt-4 border-border bg-foreground/5 text-foreground"]}
              onclick={() => thread.showMoreReplies(comment)}>
              Show {next} more {next === 1 ? "reply" : "replies"}
            </Button>
          {/if}
        {/if}
      </li>
    {/each}
  </ol>
{:else}
  <p class="text-sm text-foreground/80">No comments yet. Be the first to write one.</p>
{/if}

<Pagination
  page={data.page}
  totalPages={data.pages}
  label="Pages of comments"
  onSelect={(page) => thread.openPage(page)} />
