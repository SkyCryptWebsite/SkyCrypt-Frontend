<script lang="ts">
  import { refreshAll } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { Button } from "$ui/button";
  import * as Card from "$ui/card";
  import type { Snippet } from "svelte";
  import { SESSION_EXPIRED } from "#lib/shared/error-message";
  import ActionButton from "./ActionButton.svelte";

  type Props = {
    error: unknown;
    reset: () => void;
    /** Id of the element that gets focus after trying again. */
    contentId: string;
    children?: Snippet;
  };

  let { error, reset, contentId, children }: Props = $props();

  const titles: Record<number, string> = {
    401: "You’re signed out",
    403: "You can’t open this page",
    404: "Not found"
  };
  const { status, message } = $derived(error as App.Error);
  const permanent = $derived(status >= 400 && status < 500);
  let retrying = $state(false);

  async function retry() {
    // Resetting alone shows the failed response again while it is still cached.
    retrying = true;
    await refreshAll().finally(() => (retrying = false));
    reset();
    document.getElementById(contentId)?.focus();
  }
</script>

<Card.Root class="mx-auto w-full max-w-md rounded-xl">
  <Card.Header>
    <Card.Title>
      <h1>{titles[status] ?? "Something went wrong"}</h1>
    </Card.Title>
    <Card.Description>
      {status === 401 ? SESSION_EXPIRED : (permanent && message) || "This page couldn’t be loaded."}
    </Card.Description>
  </Card.Header>
  <Card.Footer class="flex-wrap gap-2">
    {#if status === 401}<Button href={resolve("login")} target="_blank">Sign in</Button>{/if}
    {#if !permanent || status === 401}
      <ActionButton busy={retrying} variant={status === 401 ? "outline" : "default"} onclick={retry}>
        Try again
      </ActionButton>
    {/if}
    {@render children?.()}
  </Card.Footer>
</Card.Root>
