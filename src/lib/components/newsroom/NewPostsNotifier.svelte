<script lang="ts">
  import { getNewsroomNotifications } from "$ctx";
  import type { Post } from "$types";
  import { onMount } from "svelte";
  import { toast } from "svelte-sonner";
  import NewPostsToast from "./NewPostsToast.svelte";

  interface Props {
    posts: Post[];
  }

  const { posts }: Props = $props();

  const TOAST_ID = "newsroom-new-posts";
  const notifications = getNewsroomNotifications();
  const newestUnseen = $derived(notifications.getUnseenPosts(posts)[0]);
  // svelte-sonner also calls onDismiss for the toast.dismiss() below, when the visitor only left the page.
  let leaving = false;

  $effect(() => {
    if (!newestUnseen) {
      toast.dismiss(TOAST_ID);
      return;
    }
    toast.custom(NewPostsToast, {
      id: TOAST_ID,
      duration: Number.POSITIVE_INFINITY,
      componentProps: { posts, newestUnseen },
      onDismiss: () => {
        if (!leaving) notifications.markAllSeen(posts);
      }
    });
  });

  onMount(() => () => {
    leaving = true;
    toast.dismiss(TOAST_ID);
  });
</script>
