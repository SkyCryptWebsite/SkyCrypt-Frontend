<script lang="ts">
  import * as Avatar from "$ui/avatar";
  import { cn } from "$utils";

  let { uuid, class: className }: { uuid?: string; class?: string } = $props();
</script>

<Avatar.Root class={cn("size-6 shrink-0 rounded-none after:border-none", className)}>
  <Avatar.Image
    loading="lazy"
    src="https://nmsr.nickac.dev/face/{uuid}?width=128"
    alt=""
    width={24}
    height={24}
    class="aspect-square rounded-none [image-rendering:pixelated]" />
  <Avatar.Fallback class="rounded-none bg-foreground/10" />
</Avatar.Root>
