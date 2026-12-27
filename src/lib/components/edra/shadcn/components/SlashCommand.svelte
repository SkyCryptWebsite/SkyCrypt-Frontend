<script lang="ts">
  import type { EdraCommand } from "../../commands";

  interface FilteredGroup {
    name: string;
    title: string;
    commands: EdraCommand[];
  }

  let { items, command }: { items: FilteredGroup[]; command: (item: EdraCommand) => void } = $props();

  const flat = $derived(items.flatMap((group) => group.commands));
  // Reset the selection whenever the command list changes.
  let selectedIndex = $derived.by(() => {
    void items;
    return 0;
  });

  $effect(() => {
    document.getElementById(`slash-${selectedIndex}`)?.scrollIntoView({ block: "nearest" });
  });

  function move(step: 1 | -1) {
    if (flat.length) selectedIndex = (selectedIndex + step + flat.length) % flat.length;
  }

  // Exported so the Suggestion plugin's onKeyDown can delegate here
  // instead of using a global <svelte:window> listener.
  export function handleKeyDown(e: KeyboardEvent): boolean {
    if (e.key === "ArrowDown" || ((e.ctrlKey || e.metaKey) && e.key === "j") || (e.key === "Tab" && !e.shiftKey)) {
      e.preventDefault();
      move(1);
      return true;
    }

    if (e.key === "ArrowUp" || ((e.ctrlKey || e.metaKey) && e.key === "k") || e.key === "Tab") {
      e.preventDefault();
      move(-1);
      return true;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      if (!flat.length) return false;
      command(flat[selectedIndex]);
      return true;
    }

    return false;
  }
</script>

<div
  class={[
    "fixed inset-auto z-50 max-h-72 w-56 overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md",
    !items.length && "hidden"
  ]}>
  {#each items as group (group.name)}
    <div class="px-2 py-1.5 text-xs font-medium text-muted-foreground select-none">
      {group.title}
    </div>

    {#each group.commands as item (item.name)}
      {const Icon = $derived(item.icon)}
      {const index = $derived(flat.indexOf(item))}
      <button
        id={`slash-${index}`}
        class="relative flex w-full cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-hidden transition-colors select-none
					{selectedIndex === index
          ? 'bg-accent text-accent-foreground'
          : 'text-popover-foreground hover:bg-accent hover:text-accent-foreground'}
					[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
        onpointerenter={() => (selectedIndex = index)}
        onclick={() => command(item)}>
        <Icon class="text-muted-foreground" />
        <span>{item.tooltip}</span>
      </button>
    {/each}
  {/each}
</div>
