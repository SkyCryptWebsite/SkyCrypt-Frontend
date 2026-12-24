<script lang="ts">
  import type { ClassValue } from "svelte/elements";
  import type { CommentThread } from "./thread.svelte.js";

  type Props = {
    /** The comment this line comes from. */
    id: string;
    level?: number;
    /** For answers at the same level, right below what they answer. */
    dotted?: boolean;
    thread: CommentThread;
    class?: ClassValue;
  };

  let { id, level = 0, dotted = false, thread, class: className }: Props = $props();
</script>

<!-- A shortcut for the pointer: the same button is below the comment. Centered on the head it comes from. -->
<button
  type="button"
  tabindex="-1"
  aria-hidden="true"
  title="Hide replies"
  class={["absolute flex w-4 cursor-pointer justify-center", dotted ? "-bottom-3" : "bottom-0", className]}
  style:inset-inline-start="calc(var(--step) * {level} + 0.375rem)"
  onpointerenter={() => (thread.pointedAt = id)}
  onpointerleave={() => (thread.pointedAt = "")}
  onclick={() => thread.hideReplies(id)}>
  <span
    class={[
      "transition-colors",
      dotted ? "border-s-2 border-dotted border-foreground/50" : "border-s border-foreground/15",
      thread.pointedAt === id && "border-foreground"
    ]}></span>
</button>
