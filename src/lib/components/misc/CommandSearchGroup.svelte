<script lang="ts">
  import { getFavorites, getRecentSearches } from "$ctx";
  import * as Command from "$ui/command";
  import { Avatar } from "bits-ui";

  const { ign = "", closeCommand }: { ign?: string; closeCommand: () => void } = $props();
  const favorites = getFavorites();
  const recentSearches = getRecentSearches();

  const otherFavorites = $derived(favorites.current.filter((favorite) => favorite.ign !== ign).slice(0, 5));
  const otherRecentSearches = $derived(recentSearches.current.filter((search) => search.ign !== ign).slice(0, 5));
</script>

{#snippet playerItem(item: { ign: string; uuid?: string }, group: "recent" | "favorite")}
  <Command.LinkItem
    value="{item.ign} {group}"
    href="/stats/{item.ign}"
    class="data-selected:bg-accent"
    keywords={[item.uuid, "profile", "player", `${group}s`].filter(Boolean) as string[]}
    onSelect={closeCommand}>
    <Avatar.Root class="size-4 shrink-0 bg-foreground/10">
      <Avatar.Image
        loading="lazy"
        src={
          item.uuid
            ? `https://nmsr.nickac.dev/face/${item.uuid}?width=128`
            : "https://nmsr.nickac.dev/face/bc8ea1f51f253ff5142ca11ae45193a4ad8c3ab5e9c6eec8ba7a4fcb7bac40?width=128"
        }
        alt={item.ign}
        class="aspect-square size-4 [image-rendering:pixelated]" />
      <Avatar.Fallback
        class="flex h-full items-center justify-center text-lg font-semibold text-muted-foreground uppercase">
        {item.ign.slice(0, 2)}
      </Avatar.Fallback>
    </Avatar.Root>
    {item.ign}
  </Command.LinkItem>
{/snippet}

{#if otherRecentSearches.length > 0}
  <Command.Group heading="Recent Searches">
    {#each otherRecentSearches as recentSearch, index (index)}
      {@render playerItem(recentSearch, "recent")}
    {/each}
  </Command.Group>
{/if}

{#if otherFavorites.length > 0}
  <Command.Group heading="Favorites">
    {#each otherFavorites as favorite, index (index)}
      {@render playerItem(favorite, "favorite")}
    {/each}
  </Command.Group>
{/if}
