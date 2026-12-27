<script lang="ts">
  import type { Snippet } from "svelte";
  import { JsonLd } from "#lib/components/misc";
  import { WEBSITE_JSON_LD } from "#lib/shared/seo";

  let { children }: { children: Snippet } = $props();
</script>

<JsonLd data={WEBSITE_JSON_LD} />

<article class="mx-auto max-w-3xl px-[max(1.25rem,env(safe-area-inset-right))] py-8">
  <div class="typeset typeset-article rounded-xl border glass p-4 md:p-8">
    {@render children()}
  </div>
</article>
