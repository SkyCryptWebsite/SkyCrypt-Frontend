<script lang="ts">
  import { Avatar } from "bits-ui";
  import { getAbortSignal } from "svelte";
  import { resolveTexturePack } from "#lib/shared/items/resolve-item-texture";

  type Props = {
    src?: string;
    alt?: string;
    class?: string;
    enchanted?: boolean;
    texturePack?: string;
    onresolved?: (texturePack: string | undefined) => void;
  };

  let { src, alt = "", class: className, enchanted, texturePack, onresolved }: Props = $props();

  $effect(() => {
    const textureUrl = src;
    if (!textureUrl || !onresolved) return;

    const signal = getAbortSignal();
    resolveTexturePack(textureUrl, texturePack).then((pack) => {
      if (!signal.aborted) onresolved(pack);
    });
  });
</script>

<Avatar.Image
  loading="lazy"
  decoding="async"
  width={16}
  height={16}
  {src}
  {alt}
  class={className}
  data-enchanted={enchanted} />
