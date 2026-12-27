<script lang="ts">
  import { cn } from "$utils";
  import "./editor.css";
  import TiptapContent from "../tiptap/components/TiptapContent.svelte";
  import Link from "./components/menu/Link.svelte";
  import TableMenu from "./components/menu/TableMenu.svelte";

  interface Props {
    class?: string;
  }
  const { class: className = "" }: Props = $props();
</script>

<Link />
<TableMenu axis="column" />
<TableMenu axis="row" />
<TiptapContent class={cn("relative", className)} />
