<script lang="ts">
  import type { LucideIcon } from "$types";
  import { Separator } from "$ui/separator";
  import ArrowDown from "@lucide/svelte/icons/arrow-down";
  import ArrowDownFromLine from "@lucide/svelte/icons/arrow-down-from-line";
  import ArrowLeft from "@lucide/svelte/icons/arrow-left";
  import ArrowLeftFromLine from "@lucide/svelte/icons/arrow-left-from-line";
  import ArrowRight from "@lucide/svelte/icons/arrow-right";
  import ArrowRightFromLine from "@lucide/svelte/icons/arrow-right-from-line";
  import ArrowUp from "@lucide/svelte/icons/arrow-up";
  import ArrowUpFromLine from "@lucide/svelte/icons/arrow-up-from-line";
  import Sheet from "@lucide/svelte/icons/sheet";
  import Trash from "@lucide/svelte/icons/trash";
  import type { Command } from "@tiptap/pm/state";
  import { BubbleMenu, getEditor } from "../../../tiptap";
  import {
    isColumnGripSelected,
    isRowGripSelected,
    moveColumnLeft,
    moveColumnRight,
    moveRowDown,
    moveRowUp
  } from "../../../tiptap/extensions/table";

  const { axis }: { axis: "column" | "row" } = $props();

  interface Item {
    label: string;
    icon: LucideIcon;
    run: () => void;
    destructive?: boolean;
  }

  const editor = getEditor();
  const move = (command: Command) => () => command(editor.state, editor.view.dispatch);

  const menus: Record<typeof axis, Item[][]> = {
    column: [
      [{ label: "Header Column", icon: Sheet, run: () => editor.chain().focus().toggleHeaderColumn().run() }],
      [
        {
          label: "Add Column After",
          icon: ArrowRightFromLine,
          run: () => editor.chain().focus().addColumnAfter().run()
        },
        {
          label: "Add Column Before",
          icon: ArrowLeftFromLine,
          run: () => editor.chain().focus().addColumnBefore().run()
        }
      ],
      [
        { label: "Move Column Left", icon: ArrowLeft, run: move(moveColumnLeft) },
        { label: "Move Column Right", icon: ArrowRight, run: move(moveColumnRight) }
      ],
      [
        {
          label: "Delete This Column",
          icon: Trash,
          run: () => editor.chain().focus().deleteColumn().run(),
          destructive: true
        }
      ]
    ],
    row: [
      [{ label: "Header Row", icon: Sheet, run: () => editor.chain().focus().toggleHeaderRow().run() }],
      [
        { label: "Add Row After", icon: ArrowDownFromLine, run: () => editor.chain().focus().addRowAfter().run() },
        { label: "Add Row Before", icon: ArrowUpFromLine, run: () => editor.chain().focus().addRowBefore().run() }
      ],
      [
        { label: "Move Row Up", icon: ArrowUp, run: move(moveRowUp) },
        { label: "Move Row Down", icon: ArrowDown, run: move(moveRowDown) }
      ],
      [
        {
          label: "Delete This Row",
          icon: Trash,
          run: () => editor.chain().focus().deleteRow().run(),
          destructive: true
        }
      ]
    ]
  };

  const isGripSelected = $derived(axis === "row" ? isRowGripSelected : isColumnGripSelected);

  const itemClass =
    "relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none hover:bg-accent hover:text-accent-foreground data-[variant=destructive]:text-destructive data-[variant=destructive]:hover:bg-destructive/10 data-[variant=destructive]:hover:text-destructive dark:data-[variant=destructive]:hover:bg-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground data-[variant=destructive]:*:[svg]:text-destructive!";
</script>

<BubbleMenu
  {editor}
  pluginKey={axis === "row" ? "table-row-menu" : "table-col-menu"}
  shouldShow={({ state }) => isGripSelected(state.selection)}
  options={{
    shift: true,
    autoPlacement: {
      allowedPlacements: ["top", "bottom"]
    },
    strategy: "absolute",
    scrollTarget: editor.view.dom.parentElement ?? window
  }}
  class="z-50 flex h-fit w-fit flex-col gap-1 rounded-lg border bg-popover! p-2">
  {#each menus[axis] as group, index (index)}
    {#if index > 0}
      <Separator />
    {/if}
    {#each group as item (item.label)}
      <button class={itemClass} data-variant={item.destructive ? "destructive" : undefined} onclick={item.run}>
        <item.icon />
        {item.label}
      </button>
    {/each}
  {/each}
</BubbleMenu>
