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

  $effect(() => {
    if (!newestUnseen) {
      toast.dismiss(TOAST_ID);
      return;
    }
    toast.custom(NewPostsToast, {
      id: TOAST_ID,
      duration: Number.POSITIVE_INFINITY,
      componentProps: { posts, newestUnseen }
    });
  });

  onMount(() => () => toast.dismiss(TOAST_ID));
</script>
