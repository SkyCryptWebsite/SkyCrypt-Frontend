<script lang="ts">
  import { genericTooltipTether, getInternalState } from "$ctx";
  import * as Item from "$ui/item";
  import * as Tooltip from "$ui/tooltip";
  import { cn } from "$utils";
  import Info from "@lucide/svelte/icons/info";
  import { type Snippet } from "svelte";

  type Props = {
    text: string;
    data: string | number;
    subData?: string | undefined;
    asterisk?: boolean;
    maxed?: boolean;
    class?: string | null | undefined;
    children?: Snippet;
  };

  let { text, data, subData, maxed = false, class: className, children, asterisk = !!children }: Props = $props();

  let asteriskRef = $state<HTMLElement | null>(null);

  const internalState = getInternalState();
</script>

{#if asterisk}
  <Tooltip.Trigger
    class={cn("w-fit gap-2 p-0", className)}
    onclick={() => (internalState.content = children)}
    tether={genericTooltipTether}
    payload={{
      class:
        "z-50 space-y-2 rounded-xl border glass bg-transparent p-4 text-sm glass-bg-popover performance:bg-popover",
      sideOffset: 8,
      side: "top",
      align: "center",
      customAnchor: asteriskRef,
      children
    }}>
    {#snippet child({ props })}
      <Item.Root {...props}>
        {@render additionalStatLabel()}
      </Item.Root>
    {/snippet}
  </Tooltip.Trigger>
{:else}
  <Item.Root class={cn("w-fit gap-2 p-0", className)}>
    {@render additionalStatLabel()}
  </Item.Root>
{/if}

{#snippet additionalStatLabel()}
  <Item.Content class="flex w-fit basis-auto flex-row items-center text-base font-bold text-muted-foreground">
    <div class={asterisk ? "contents" : "flex items-center gap-1"}>
      <div class={cn("capitalize", { "text-accent-2": maxed })}>{text}:</div>

      <span class={cn("-mr-0.5", maxed ? "text-accent-2" : "text-foreground")}>
        {data}

        {#if subData}
          <span class="text-foreground/80">
            {subData}
          </span>
        {/if}
      </span>

      {#if asterisk}
        <Item.Media variant="icon" bind:ref={asteriskRef} class="size-3 -translate-y-1">
          <Info />
        </Item.Media>
      {/if}
    </div>
  </Item.Content>
{/snippet}
