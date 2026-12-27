<script lang="ts">
  import { getNewsroomNotifications } from "$ctx";
  import TypeBadge from "$src/lib/components/newsroom/TypeBadge.svelte";
  import type { Post } from "$types";
  import { Button } from "$ui/button";
  import ImageIcon from "@lucide/svelte/icons/image";
  import Newspaper from "@lucide/svelte/icons/newspaper";
  import { Avatar } from "bits-ui";

  interface Props {
    posts: Post[];
    newestUnseen: Post;
    closeToast?: () => void;
  }

  const { posts, newestUnseen, closeToast }: Props = $props();
  const notifications = getNewsroomNotifications();

  const thumb = $derived(newestUnseen.heroImage);

  function dismiss() {
    notifications.markAllSeen(posts);
    closeToast?.();
  }
</script>

<section class="flex w-full max-w-sm flex-col gap-2 px-4 py-3 text-foreground shadow-lg shadow-black/10">
  <div class="flex items-center gap-3">
    {#if thumb}
      <Avatar.Root class="aspect-video h-12 shrink-0 overflow-hidden rounded-lg border">
        <Avatar.Image
          src={thumb.url}
          alt={thumb.alt}
          width={thumb.width}
          height={thumb.height}
          loading="lazy"
          class="size-full object-cover" />
        <Avatar.Fallback class="flex size-full items-center justify-center bg-foreground/10">
          <ImageIcon class="size-5" aria-label="Image failed to load" />
        </Avatar.Fallback>
      </Avatar.Root>
    {:else}
      <div class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
        <Newspaper class="size-5" />
      </div>
    {/if}
    <p class="line-clamp-2 min-w-0 flex-1 text-base leading-tight font-bold">{newestUnseen.title}</p>
  </div>

  <div class="flex items-center justify-end gap-2">
    <TypeBadge type={newestUnseen.type} />
    <Button aria-label="Close newsroom notifications" class="ms-auto" onclick={dismiss} variant="outline">Close</Button>
    <Button href="/newsroom/{newestUnseen.slug}" onclick={dismiss}>Read</Button>
  </div>
</section>
