<script lang="ts">
  import { Button } from "$ui/button";
  import { Separator } from "$ui/separator";
  import { cn } from "$utils";
  import { commands } from "../../commands";
  import { getEditor, useEditorTransaction } from "../../tiptap";
  import { toolbarFocus } from "./toolbar-focus";
  import Colors from "./tools/Colors.svelte";
  import Export from "./tools/Export.svelte";
  import Tooltip from "./Tooltip.svelte";
  interface Props {
    class?: string;
  }
  const { class: className }: Props = $props();

  const editor = getEditor();

  const transaction = useEditorTransaction(editor);
  const commandsKeys = Object.keys(commands);

  function isActive(command: (typeof commands)[string][number]): boolean {
    void transaction.version;
    return command.isActive?.(editor) ?? false;
  }
  function isClickable(command: (typeof commands)[string][number]): boolean {
    void transaction.version;
    return command.clickable?.(editor) ?? true;
  }
</script>

<div
  class={cn("flex h-full w-fit items-center gap-2", className)}
  role="toolbar"
  aria-label="Formatting"
  {@attach toolbarFocus}>
  {#each commandsKeys as key (key)}
    {const group = $derived(commands[key])}
    {#each group as command, idx (idx)}
      {const Icon = $derived(command.icon)}
      <Tooltip tooltip={command.tooltip} shortCut={command.shortCut ?? ""}>
        {#snippet children(props)}
          <Button
            {...props}
            variant="ghost"
            size="icon"
            class={cn("aria-disabled:opacity-50", isActive(command) && "bg-foreground/10 text-foreground")}
            aria-pressed={command.isActive ? isActive(command) : undefined}
            aria-disabled={!isActive(command) && !isClickable(command)}
            onclick={() => {
              if (isClickable(command)) command.onClick?.(editor);
            }}>
            <Icon />
          </Button>
        {/snippet}
      </Tooltip>
    {/each}
    <Separator orientation="vertical" class="h-6!" />
  {/each}
  <Colors />
  <Export />
</div>
