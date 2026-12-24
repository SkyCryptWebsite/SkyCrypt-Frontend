<script lang="ts" generics="T extends string">
  import * as ToggleGroup from "$ui/toggle-group";

  type Props = {
    options: readonly T[];
    value: T;
    onSelect: (value: T) => void;
    label: string;
  };

  let { options, value, onSelect, label }: Props = $props();
</script>

<!-- Pressing the active filter would clear the group, but one always applies. -->
<ToggleGroup.Root
  type="single"
  spacing={2}
  class="min-w-0 flex-wrap"
  aria-label={label}
  bind:value={() => value as string, (next) => next && onSelect(next as T)}>
  {#each options as option (option)}
    <ToggleGroup.Item
      value={option}
      class="rounded-full bg-foreground/10 px-3.5 text-muted-foreground capitalize data-[state=on]:bg-foreground data-[state=on]:text-background">
      {option}
    </ToggleGroup.Item>
  {/each}
</ToggleGroup.Root>
