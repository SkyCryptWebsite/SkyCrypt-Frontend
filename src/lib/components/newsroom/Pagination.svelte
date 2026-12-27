<script lang="ts">
  import { Button } from "$ui/button";
  import ChevronLeft from "@lucide/svelte/icons/chevron-left";
  import ChevronRight from "@lucide/svelte/icons/chevron-right";
  import ChevronsLeft from "@lucide/svelte/icons/chevrons-left";
  import ChevronsRight from "@lucide/svelte/icons/chevrons-right";

  interface Props {
    page: number;
    totalPages: number;
    /** For pages with their own address. */
    baseHref?: string;
    onSelect?: (page: number) => void;
    label?: string;
  }

  let { page, totalPages, baseHref, onSelect, label = "Pagination" }: Props = $props();

  const hrefFor = (n: number) => {
    if (baseHref === undefined) return undefined;
    if (n <= 1) return baseHref;
    const sep = baseHref.includes("?") ? "&" : "?";
    return `${baseHref}${sep}page=${n}`;
  };

  const atFirst = $derived(page <= 1);
  const atLast = $derived(page >= totalPages);
  const buttons = $derived([
    { label: "First page", icon: ChevronsLeft, to: 1, off: atFirst },
    { label: "Previous page", icon: ChevronLeft, to: page - 1, off: atFirst },
    { label: "Next page", icon: ChevronRight, to: page + 1, off: atLast },
    { label: "Last page", icon: ChevronsRight, to: totalPages, off: atLast }
  ]);
</script>

{#if totalPages > 1}
  <nav aria-label={label} class="flex items-center justify-end gap-1">
    <span class="px-4 text-sm font-semibold text-muted-foreground tabular-nums">
      Page <span class="font-bold text-foreground">{page}</span> of
      <span class="font-bold text-foreground">{totalPages}</span>
    </span>

    {#each buttons as { label, icon: Icon, to, off } (label)}
      <Button
        class="aria-disabled:pointer-events-none aria-disabled:opacity-50"
        href={off ? undefined : hrefFor(to)}
        onclick={off ? undefined : () => onSelect?.(to)}
        aria-disabled={off}
        aria-label={label}
        variant="outline">
        <Icon />
      </Button>
    {/each}
  </nav>
{/if}
