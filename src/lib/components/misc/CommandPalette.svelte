<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { getInternalState, getRecentSearches } from "$ctx";
  import * as Command from "$ui/command";
  import { Spinner } from "$ui/spinner";
  import Search from "@lucide/svelte/icons/search";
  import { isHttpError } from "@sveltejs/kit";
  import { computeCommandScore } from "bits-ui";
  import { findPlayer, parsePlayerSearch } from "#lib/shared/player-search";
  import CommandPagesGroup from "./CommandPagesGroup.svelte";
  import CommandSearchGroup from "./CommandSearchGroup.svelte";
  import CommandSettingsGroup from "./CommandSettingsGroup.svelte";

  let { ign = "" }: { ign?: string } = $props();

  let commandValue = $state("");
  let searchQuery = $state<string>("");
  let submittedSearchLoading = $state(false);
  let submittedSearchError = $state<string>();

  const internalState = getInternalState();
  const recentSearches = getRecentSearches();

  function resetSearchState() {
    commandValue = "";
    searchQuery = "";
    submittedSearchLoading = false;
    submittedSearchError = undefined;
  }

  function customFilter(commandValue: string, search: string, commandKeywords?: string[]): number {
    return commandValue === "search" ? 0.98 : computeCommandScore(commandValue, search, commandKeywords);
  }

  function setCommandOpen(open: boolean) {
    internalState.openCommand = open;
    if (!open) {
      resetSearchState();
    }
  }

  function closeCommand() {
    setCommandOpen(false);
  }

  async function submitSearch() {
    const search = parsePlayerSearch(searchQuery);
    if (submittedSearchLoading || !search) return;

    submittedSearchLoading = true;
    submittedSearchError = undefined;

    try {
      const { ign, uuid } = await findPlayer(search.ign);
      if (uuid) recentSearches.add({ ign, uuid });
      await goto(resolve("/stats/[ign=ign]/[[profile=profile]]", { ign, profile: search.profile }));
      closeCommand();
    } catch (err) {
      submittedSearchError = isHttpError(err) ? err.body.message : "Something went wrong";
    } finally {
      submittedSearchLoading = false;
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    submittedSearchError = undefined;
    if (commandValue && commandValue !== "search") return;
    const k = e.key?.toLowerCase();
    if (k === "enter" || k === "search") {
      e.preventDefault();
      void submitSearch();
    }
  }
</script>

<Command.Dialog
  class="glass glass-bg-popover *:data-[slot='command']:bg-transparent"
  bind:open={() => internalState.openCommand, setCommandOpen}
  bind:value={commandValue}
  filter={customFilter}>
  <Command.Input
    placeholder="Type a command or search..."
    bind:value={searchQuery}
    onkeydown={handleKeydown}
    disabled={submittedSearchLoading} />

  <Command.List class="">
    {#if submittedSearchError}
      <Command.Empty forceMount role="alert">
        {submittedSearchError}
      </Command.Empty>
    {/if}

    <CommandSearchGroup {ign} {closeCommand} />

    <CommandPagesGroup {closeCommand} />

    <CommandSettingsGroup {closeCommand} />

    {#if searchQuery.length && !submittedSearchError}
      <Command.Group heading="Actions">
        <Command.Item
          value="search"
          keywords={[searchQuery, "search", "find", "profile"]}
          onSelect={() => {
            void submitSearch();
          }}>
          {#if submittedSearchLoading}
            <Spinner />
          {:else}
            <Search class="size-4 text-foreground" />
          {/if}

          Search for {searchQuery}
        </Command.Item>
      </Command.Group>
    {/if}
  </Command.List>
</Command.Dialog>
