<script lang="ts">
  import { formatNumber } from "#lib/components/dashboard/format";
  import type { CommentThread } from "./thread.svelte.js";

  let { thread }: { thread: CommentThread } = $props();
</script>

{#snippet link(label: string)}
  <a
    href="#comments"
    class="hit-area-2 text-foreground/80 underline underline-offset-4 transition-colors hover:text-foreground">
    {label}
  </a>
{/snippet}

<svelte:boundary>
  <!-- The same query as the list below, so it loads once and follows new comments. -->
  {const { total } = $derived(await thread.list)}
  {@render link(total ? `${formatNumber(total)} ${total === 1 ? "comment" : "comments"}` : "Comments")}
  {#snippet pending()}{@render link("Comments")}{/snippet}
  {#snippet failed()}{@render link("Comments")}{/snippet}
</svelte:boundary>
