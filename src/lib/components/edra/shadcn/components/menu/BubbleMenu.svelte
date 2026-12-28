<script lang="ts">
  import { Button } from "$ui/button";
  import { Separator } from "$ui/separator";
  import { cn } from "$utils";
  import AlignLeft from "@lucide/svelte/icons/align-left";
  import Minus from "@lucide/svelte/icons/minus";
  import type { BubbleMenuPluginProps } from "@tiptap/extension-bubble-menu";
  import { commands } from "../../../commands";
  import { BubbleMenu, getEditor, isTextSelection, useEditorTransaction } from "../../../tiptap";
  import { isColumnGripSelected, isRowGripSelected } from "../../../tiptap/extensions/table";
  import Colors from "../tools/Colors.svelte";
  import CommandMenu from "../tools/CommandMenu.svelte";
  import FontSize from "../tools/FontSize.svelte";
  import Link from "../tools/Link.svelte";
  import Tooltip from "../Tooltip.svelte";
  interface Props {
    class?: string;
  }
  const { class: className }: Props = $props();

  const editor = getEditor();

  const transaction = useEditorTransaction(editor);
  const commandsKeys = Object.keys(commands).filter((c) => !["media", "table", "undo-redo", "headings"].includes(c));

  function isActive(command: (typeof commands)[string][number]): boolean {
    void transaction.version;
    return command.isActive?.(editor) ?? false;
  }
  function isClickable(command: (typeof commands)[string][number]): boolean {
    void transaction.version;
    return command.clickable?.(editor) ?? true;
  }
  const hiddenIn = ["link", "codeBlock", "mediaPlaceholder", "image", "video", "iframe", "audio"];
  const shouldShow: BubbleMenuPluginProps["shouldShow"] = ({ editor, view, state: { selection, doc } }) => {
    if (view.dragging || selection.empty) return false;
    if (hiddenIn.some((name) => editor.isActive(name))) return false;
    // Selected rows and columns have their own menu.
    if (isRowGripSelected(selection) || isColumnGripSelected(selection)) return false;

    // Sometime check for `empty` is not enough.
    // Doubleclick an empty paragraph returns a node size of 2.
    // So we check also for an empty text size.
    return !isTextSelection(selection) || doc.textBetween(selection.from, selection.to).length > 0;
  };
</script>

<BubbleMenu
  pluginKey="edra-bubble-menu"
  {editor}
  {shouldShow}
  options={{
    shift: true,
    autoPlacement: {
      allowedPlacements: ["top", "top-end", "top-start"]
    },
    strategy: "absolute",
    scrollTarget: editor.view.dom.parentElement ?? window
  }}
  class={cn("flex w-fit items-center rounded-xl border glass glass-bg-popover", className)}>
  {#each commandsKeys as key (key)}
    {const group = $derived(commands[key])}
    {#if key === "lists"}
      <CommandMenu label="Lists" commands={group} icon={Minus} />
    {:else if key === "alignment"}
      <CommandMenu label="Alignment" commands={group} icon={AlignLeft} />
    {:else}
      {#each group as command, idx (idx)}
        {#if command.name === "link"}
          <Link />
        {:else if command.name !== "paragraph"}
          {const Icon = $derived(command.icon)}
          <Tooltip tooltip={command.tooltip} shortCut={command.shortCut}>
            {#snippet children(props)}
              <Button
                {...props}
                variant="ghost"
                size="icon"
                class={cn(isActive(command) && "bg-muted text-primary")}
                disabled={!isClickable(command)}
                onclick={() => {
                  command.onClick?.(editor);
                }}>
                <Icon />
              </Button>
            {/snippet}
          </Tooltip>
        {/if}
      {/each}
      <Separator orientation="vertical" class="h-4!" />
    {/if}
  {/each}
  <FontSize />
  <Colors />
</BubbleMenu>
