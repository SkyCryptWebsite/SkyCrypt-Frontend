<script lang="ts">
  import { Button, type ButtonSize, type ButtonVariant } from "$ui/button";
  import { Spinner } from "$ui/spinner";
  import { cn } from "$utils";
  import type { Component } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";

  type Props = Pick<
    HTMLButtonAttributes,
    "type" | "name" | "value" | "class" | "onclick" | "children" | "aria-label"
  > & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    /** This action is running. */
    busy?: boolean;
    /** Another action is running, so this one has to wait. */
    blocked?: boolean;
    icon?: Component;
  };

  let { busy = false, blocked = false, icon: Icon, onclick, class: className, children, ...rest }: Props = $props();
  const unavailable = $derived(busy || blocked);
</script>

<!-- `aria-disabled`, because a focused button that becomes `disabled` drops keyboard users back to the top of the page. -->
<Button
  {...rest}
  class={cn("aria-disabled:cursor-default aria-disabled:opacity-50", className)}
  aria-disabled={unavailable}
  aria-busy={busy}
  onclick={(event: MouseEvent) => {
    if (unavailable) event.preventDefault();
    else onclick?.(event as Parameters<NonNullable<typeof onclick>>[0]);
  }}>
  {#if busy}<Spinner data-icon="inline-start" />{:else if Icon}<Icon data-icon="inline-start" />{/if}
  {@render children?.()}
</Button>
