<script lang="ts">
  import { serializeInlineJson } from "#lib/shared/seo";

  type Props = {
    data: Record<string, unknown> | ReadonlyArray<Record<string, unknown>>;
  };

  const { data }: Props = $props();
</script>

<svelte:head>
  <svelte:element this={"script"} type="application/ld+json">{serializeInlineJson(data)}</svelte:element>
</svelte:head>
