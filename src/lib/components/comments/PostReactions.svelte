<script lang="ts">
  import { getPostReactions, react } from "#lib/shared/comments.remote";
  import Reactions from "./Reactions.svelte";

  let { postId }: { postId: string } = $props();
  const query = $derived(getPostReactions(postId));
  const data = $derived(await query);
</script>

<Reactions
  reactions={data.reactions}
  signedIn={data.signedIn}
  subject="this post"
  onReact={async (reaction, on) => query.set({ ...data, reactions: await react({ postId, reaction, on }) })} />
