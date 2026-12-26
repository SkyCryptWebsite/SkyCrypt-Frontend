<script lang="ts">
  import { resolve } from "$app/paths";
  import { getFavorites, getInternalState } from "$ctx";
  import type { Contributor } from "$routes/contributors.remote";
  import { Role } from "$routes/enums";
  import type { LucideIcon } from "$types";
  import * as Item from "$ui/item";
  import * as Tooltip from "$ui/tooltip";
  import CodeXml from "@lucide/svelte/icons/code-xml";
  import GitPullRequestArrow from "@lucide/svelte/icons/git-pull-request-arrow";
  import Server from "@lucide/svelte/icons/server";
  import Star from "@lucide/svelte/icons/star";
  import { cn } from "#lib/shared/utils";

  interface Props {
    user: Contributor;
    options?: {
      tip?: boolean;
      favorite?: boolean;
    };
  }

  let { user, options }: Props = $props();

  const icons: Record<Role, LucideIcon | string> = {
    [Role.MAINTAINER]: CodeXml,
    [Role.FACILITATOR]: Server,
    [Role.CONTRIBUTOR]: GitPullRequestArrow,
    [Role.FAVORITE]: Star,
    [Role.TECHNOBLADE]: "/img/icons/technoblade.svg"
  };

  const username = $derived(user.username ?? "???");
  const favorites = getFavorites();
  const internalState = getInternalState();
</script>

{#snippet tooltipContent()}
  <p class="font-semibold text-muted-foreground capitalize">
    {#if options?.favorite}
      Favorited
    {:else if user.role}
      SkyCrypt {Role[user.role].toLowerCase()}
    {/if}
  </p>
{/snippet}

<Item.Root
  variant="outline"
  class={cn("relative glass", {
    "delay-75 duration-300 ease-out interact:scale-95 [a]:transition-[scale] standard:[a]:hover:bg-inherit":
      !options?.tip
  })}>
  {#snippet child({ props })}
    <svelte:element
      this={options?.tip ? "div" : "a"}
      {...props}
      href={options?.tip ? undefined : resolve("/stats/[ign=ign]/[[profile=profile]]", { ign: user.id })}
      rel={options?.tip ? undefined : "nofollow"}>
      <Item.Media variant="image" class="size-16 translate-y-0! self-center-safe! rounded-none">
        <img
          loading="lazy"
          src={
            options?.tip
              ? "https://nmsr.nickac.dev/face/bc8ea1f51f253ff5142ca11ae45193a4ad8c3ab5e9c6eec8ba7a4fcb7bac40?width=128"
              : `https://nmsr.nickac.dev/face/${user.id}?width=128`
          }
          alt={username} />
      </Item.Media>
      <Item.Content>
        <Item.Title>{username}</Item.Title>
        {#if user.quote}
          <Item.Description class={cn(user.role === Role.TECHNOBLADE ? "italic" : "")}>
            {@html user.quote}
          </Item.Description>
        {/if}
      </Item.Content>
      {#if user.role}
        {const Icon = $derived(icons[user.role])}
        <Tooltip.Root>
          <Tooltip.Trigger
            class="absolute right-1 bottom-1 p-1"
            aria-label={
              options?.favorite ? `Remove ${username} from favorites` : `SkyCrypt ${Role[user.role].toLowerCase()}`
            }
            onclick={(event) => {
              if (!options?.favorite) {
                internalState.content = tooltipContent;
              } else {
                event.preventDefault();
                favorites.current = favorites.current.filter((favorite) => favorite.uuid !== user.id);
              }
            }}>
            {#if typeof Icon === "string"}
              <img src={Icon} alt="Technoblade Icon" class="size-4" />
            {:else}
              <Icon
                class={cn(
                  "size-4",
                  options?.favorite
                    ? "fill-[oklch(75.25%_0.0023_17.21)] stroke-[oklch(75.25%_0.0023_17.21)]"
                    : "text-muted-foreground"
                )} />
            {/if}
          </Tooltip.Trigger>

          <Tooltip.Content
            class="z-50 rounded-xl border glass bg-transparent p-4 text-sm glass-bg-popover performance:bg-popover"
            sideOffset={8}
            side="top"
            align="center"
            arrowClasses="hidden">
            {@render tooltipContent()}
          </Tooltip.Content>
        </Tooltip.Root>
      {/if}
    </svelte:element>
  {/snippet}
</Item.Root>
