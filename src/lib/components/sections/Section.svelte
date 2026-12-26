<script lang="ts">
  import { cn } from "$utils";
  import type { Snippet } from "svelte";
  import type { SectionName } from "#lib/sections/types";

  type Props = {
    id: SectionName | "Catacombs" | "Master_Catacombs";
    class?: string;
    children?: Snippet;
  };

  let { id, class: className, children }: Props = $props();
</script>

<section {id} class={cn("mx-auto scroll-m-32", className)}>
  {@render children?.()}
</section>
