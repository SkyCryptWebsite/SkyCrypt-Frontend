<script lang="ts">
  import { AllStatsContext, setAllStatsContext, setHoverContext } from "$ctx";
  import { initInternalState } from "$ctx/internal.svelte";
  import { initTheme } from "$ctx/themes.svelte";
  import { Tooltip } from "bits-ui";
  import type { Component } from "svelte";
  import type { IsHover } from "#lib/hooks/is-hover.svelte.js";

  interface Props {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    component: Component<any>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    componentProps?: Record<string, any>;
    withTooltipProvider?: boolean;
  }

  let { component: TestComponent, componentProps = {}, withTooltipProvider = false }: Props = $props();

  setHoverContext({ current: true } as IsHover);
  setAllStatsContext(new AllStatsContext());
  initInternalState();
  initTheme();
</script>

{#if withTooltipProvider}
  <Tooltip.Provider>
    <TestComponent {...componentProps} />
  </Tooltip.Provider>
{:else}
  <TestComponent {...componentProps} />
{/if}
