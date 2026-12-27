<script lang="ts">
  import { Button, buttonVariants } from "$ui/button";
  import * as DropdownMenu from "$ui/dropdown-menu";
  import { bustCache, cn } from "$utils";
  import Captions from "@lucide/svelte/icons/captions";
  import CopyIcon from "@lucide/svelte/icons/copy";
  import EllipsisVertical from "@lucide/svelte/icons/ellipsis-vertical";
  import Fullscreen from "@lucide/svelte/icons/fullscreen";
  import RefreshCw from "@lucide/svelte/icons/refresh-cw";
  import AlignCenter from "@lucide/svelte/icons/text-align-center";
  import AlignRight from "@lucide/svelte/icons/text-align-end";
  import AlignLeft from "@lucide/svelte/icons/text-align-start";
  import Trash from "@lucide/svelte/icons/trash-2";
  import type { NodeViewProps } from "@tiptap/core";
  import type { Snippet } from "svelte";
  import { NodeViewWrapper } from "../../tiptap";
  import { duplicateContent } from "../../utils";

  interface MediaExtendedProps extends NodeViewProps {
    children: Snippet<[]>;
  }

  const { node, editor, selected, deleteNode, updateAttributes, children }: MediaExtendedProps = $props();

  const minWidthPercent = 20;
  const maxWidthPercent = 100;
  const handles = [
    ["left", -1],
    ["right", 1]
  ] as const;

  let resizing = $state(false);
  let start = { x: 0, width: 0, parentWidth: 0 };
  let openedMore = $state(false);

  function startResize(event: PointerEvent & { currentTarget: HTMLElement }) {
    const handle = event.currentTarget;
    const wrapper = handle.closest<HTMLElement>("[data-node-view-wrapper]");
    if (!wrapper?.parentElement) return;
    handle.setPointerCapture(event.pointerId);
    start = { x: event.clientX, width: wrapper.offsetWidth, parentWidth: wrapper.parentElement.offsetWidth };
    resizing = true;
  }

  function resize(event: PointerEvent, direction: 1 | -1) {
    if (!resizing) return;
    const width = start.width + (event.clientX - start.x) * direction;
    const percent = Math.max(Math.min((width / start.parentWidth) * 100, maxWidthPercent), minWidthPercent);
    updateAttributes({ width: `${percent}%` });
  }
</script>

<NodeViewWrapper
  class={cn(
    "relative my-4! flex flex-col rounded-md border border-transparent",
    // eslint-disable-next-line shadcn/no-unknown-classes
    selected && "is-media-selected",
    node.attrs.align === "left" && "left-0 translate-x-0",
    node.attrs.align === "center" && "left-1/2 -translate-x-1/2",
    node.attrs.align === "right" && "left-full -translate-x-full"
  )}
  style={`width: ${node.attrs.width}`}>
  <div class="group relative flex flex-col rounded-md">
    {@render children()}
    {#if node.attrs.title !== null && node.attrs.title.trim() !== ""}
      <input
        value={node.attrs.title}
        type="text"
        class="my-1 w-full bg-transparent text-center text-sm text-muted-foreground outline-none"
        onchange={(e) => {
          const target = e.target as HTMLInputElement;
          updateAttributes({ title: target.value });
        }} />
    {/if}
    {#each handles as [side, direction] (side)}
      <!-- The node is draggable, so a mousedown here would drag the media instead of resizing it. -->
      <div
        role="button"
        tabindex="0"
        aria-label="Back"
        class={[
          "absolute inset-y-0 z-20 flex w-5 cursor-col-resize touch-none items-center p-2",
          side === "left" ? "left-0 justify-start" : "right-0 justify-end"
        ]}
        onpointerdown={startResize}
        onpointermove={(event) => resize(event, direction)}
        onlostpointercapture={() => (resizing = false)}
        onmousedown={(event) => event.preventDefault()}>
        <div class="z-20 h-16 w-1 rounded-xl border bg-muted opacity-0 transition-all group-hover:opacity-100"></div>
      </div>
    {/each}
    <div
      class={cn(
        "absolute -top-2 left-[calc(50%-3rem)] z-50! flex items-center gap-1 rounded-md border bg-background/50 p-1 opacity-0 backdrop-blur-sm transition-opacity",
        !resizing && "group-hover:opacity-100",
        openedMore && "opacity-100"
      )}>
      <Button
        variant="ghost"
        size="icon-xs"
        class={cn(node.attrs.align === "left" && "bg-muted")}
        onclick={() => updateAttributes({ align: "left" })}
        title="Align Left">
        <AlignLeft />
      </Button>
      <Button
        variant="ghost"
        size="icon-xs"
        class={cn(node.attrs.align === "center" && "bg-muted")}
        onclick={() => updateAttributes({ align: "center" })}
        title="Align Center">
        <AlignCenter />
      </Button>
      <Button
        variant="ghost"
        size="icon-xs"
        class={cn(node.attrs.align === "right" && "bg-muted")}
        onclick={() => updateAttributes({ align: "right" })}
        title="Align Right">
        <AlignRight />
      </Button>
      <DropdownMenu.Root bind:open={openedMore}>
        <DropdownMenu.Trigger class={buttonVariants({ variant: "ghost", size: "icon-xs" })} title="More Options">
          <EllipsisVertical />
        </DropdownMenu.Trigger>
        <DropdownMenu.Content align="start" class="mt-1 overflow-auto text-sm">
          <DropdownMenu.Item
            onclick={() => {
              if (node.attrs.title === null || node.attrs.title.trim() === "")
                updateAttributes({
                  title: "Your Media Caption"
                });
            }}>
            <Captions />
            Caption
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onclick={() => {
              duplicateContent(editor, node);
            }}>
            <CopyIcon />
            Duplicate
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onclick={() => {
              updateAttributes({
                width: "100%"
              });
            }}>
            <Fullscreen />
            Full Screen
          </DropdownMenu.Item>
          {#if node.type.name === "image"}
            <DropdownMenu.Item onclick={() => updateAttributes({ src: bustCache(node.attrs.src) })}>
              <RefreshCw />
              Refresh Cache
            </DropdownMenu.Item>
          {/if}
          <DropdownMenu.Item
            onclick={() => {
              deleteNode();
            }}
            class="text-destructive">
            <Trash />
            Delete
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    </div>
  </div>
</NodeViewWrapper>
