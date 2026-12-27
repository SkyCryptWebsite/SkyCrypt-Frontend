<script lang="ts">
  import { MODERATION_RULES, type ModerationRule } from "#lib/shared/moderation";

  type Props = {
    row: { status: string; reviewBlock: string | null; flags: ModerationRule[] | null };
    canReview: boolean;
  };

  let { row, canReview }: Props = $props();
</script>

{#if row.status === "pending"}
  {#if canReview && row.reviewBlock}
    <span class="block text-xs text-muted-foreground">Needs another reviewer</span>
  {/if}
  {#if row.flags?.length}
    <span class="block text-xs whitespace-normal text-muted-foreground">
      Flagged: {row.flags.map((rule) => MODERATION_RULES[rule]).join(", ")}
    </span>
  {/if}
{/if}
