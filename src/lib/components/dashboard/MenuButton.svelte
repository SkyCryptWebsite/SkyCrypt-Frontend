<script lang="ts">
  import { Button } from "$ui/button";
  import { useSidebar } from "$ui/sidebar";
  import PanelLeftIcon from "@lucide/svelte/icons/panel-left";

  let { label }: { label: string } = $props();
  const sidebar = useSidebar();
</script>

<Button variant="outline" class="h-11" aria-expanded={sidebar.openMobile} onclick={() => sidebar.toggle()}>
  <PanelLeftIcon data-icon="inline-start" />
  {label}
</Button>
