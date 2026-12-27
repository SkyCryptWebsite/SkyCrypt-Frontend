<script lang="ts">
  import { SectionSubtitle } from "$components/sections";
  import * as Collapsible from "$ui/collapsible";
  import { cn } from "$utils";
  import ChevronsDownUp from "@lucide/svelte/icons/chevrons-down-up";
  import ChevronsUpDown from "@lucide/svelte/icons/chevrons-up-down";
  import type { Snippet } from "svelte";

  type Props = {
    children: Snippet;
    class?: string;
  };

  const { children, class: classList }: Props = $props();
</script>

<Collapsible.Trigger class={cn("group hit-area-2 flex h-full w-full items-center py-4", classList)}>
  <div class="grid size-5 place-items-center">
    <ChevronsUpDown
      class="absolute size-5 transition-[opacity,scale,filter] duration-700 ease-out group-data-[state=open]:scale-80 group-data-[state=open]:opacity-0 group-data-[state=open]:blur-xs motion-reduce:transition-none" />
    <ChevronsDownUp
      class="absolute size-5 transition-[opacity,scale,filter] duration-700 ease-out group-data-[state=closed]:scale-80 group-data-[state=closed]:opacity-0 group-data-[state=closed]:blur-xs motion-reduce:transition-none" />
  </div>

  <SectionSubtitle>{@render children?.()}</SectionSubtitle>
</Collapsible.Trigger>
