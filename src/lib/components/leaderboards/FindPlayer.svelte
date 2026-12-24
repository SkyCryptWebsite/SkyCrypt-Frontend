<script lang="ts">
  import { goto } from "$app/navigation";
  import * as InputGroup from "$ui/input-group";
  import { Spinner } from "$ui/spinner";
  import SearchIcon from "@lucide/svelte/icons/search";
  import { isHttpError } from "@sveltejs/kit";
  import { getPlayerLeaderboardRanks } from "#lib/shared/api/skycrypt-api.remote";
  import { bestRankHref } from "#lib/shared/leaderboards";

  type Props = { leaderboard: string };

  let { leaderboard }: Props = $props();

  let player = $state("");
  let loading = $state(false);
  let message = $state<string>();

  async function find(event: SubmitEvent) {
    event.preventDefault();
    const name = player.trim();
    if (!name || loading) return;

    loading = true;
    message = undefined;
    try {
      const href = bestRankHref(await getPlayerLeaderboardRanks({ player: name }), leaderboard);
      // eslint-disable-next-line svelte/no-navigation-without-resolve -- Resolved in leaderboards.ts.
      if (href) await goto(href);
      else message = `${name} isn't on this leaderboard.`;
    } catch (err) {
      message =
        (isHttpError(err) && err.status < 500 && err.body.message) || "Couldn't look up that player. Try again.";
    } finally {
      loading = false;
    }
  }
</script>

<search class="w-full @3xl:max-w-sm">
  <form onsubmit={find}>
    <InputGroup.Root class="h-11">
      <InputGroup.Addon>
        {#if loading}<Spinner />{:else}<SearchIcon aria-hidden="true" />{/if}
      </InputGroup.Addon>
      <InputGroup.Input
        type="search"
        bind:value={player}
        autocapitalize="none"
        autocorrect="off"
        spellcheck={false}
        enterkeyhint="search"
        placeholder="Find a player"
        aria-label="Find a player on this leaderboard" />
    </InputGroup.Root>
  </form>
  <p role="status" class="text-sm font-semibold text-muted-foreground not-empty:mt-2">{message}</p>
</search>
