<script lang="ts">
  import type { PageProps } from "./$types";
  import PostEditor from "./post-editor.svelte";

  let { params }: PageProps = $props();
</script>

<PostEditor id={params.id} />
