<script lang="ts">
  import Item from "#lib/components/item/Item.svelte";
  import TooltipSetup from "#lib/components/tooltip/TooltipSetup.svelte";

  let { showItem, data }: { showItem: boolean; data: Promise<string> } = $props();
</script>

{#if showItem}
  <Item piece={{ display_name: "AXE", texture_path: "/api/item/AXE" }} />
{/if}
<p>{await data}</p>
<TooltipSetup />
