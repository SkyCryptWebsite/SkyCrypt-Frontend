<script lang="ts">
  import { buttonVariants } from "$ui/button/button.svelte";
  import { Input } from "$ui/input";
  import * as Popover from "$ui/popover";
  import { NodeViewContent, NodeViewWrapper, type NodeViewProps } from "../../tiptap";

  const { node, updateAttributes }: NodeViewProps = $props();

  const emoji = $derived(node.attrs.emoji ?? "💡");

  function handleEmojiInput({ currentTarget: input }: Event & { currentTarget: HTMLInputElement }) {
    if (!input.value) return;
    // Flags and families are one character on screen but several code points.
    const characters = Array.from(new Intl.Segmenter().segment(input.value), ({ segment }) => segment);
    input.value = characters.find((character) => character !== emoji) ?? emoji;
    updateAttributes({ emoji: input.value });
  }
</script>

<NodeViewWrapper class="my-4 flex gap-3 rounded-lg border bg-muted p-4 transition-colors dark:bg-muted/50">
  <div contenteditable="false" class="mt-0.5 flex items-start select-none">
    <Popover.Root>
      <Popover.Trigger class={buttonVariants({ variant: "ghost", size: "icon", class: "p-0! text-lg" })}>
        {emoji}
      </Popover.Trigger>
      <Popover.Content class="flex w-48 flex-col gap-2 shadow-lg" side="bottom" align="start">
        <div class="flex flex-col gap-1.5">
          <label for="emoji" class="text-[10px] font-bold text-muted-foreground uppercase">Emoji Icon</label>
          <Input
            id="emoji"
            value={emoji}
            oninput={handleEmojiInput}
            placeholder="Paste or type an emoji..."
            class="h-8 text-sm" />
        </div>
      </Popover.Content>
    </Popover.Root>
  </div>

  <div class="min-w-2 flex-1 leading-relaxed">
    <!-- eslint-disable-next-line shadcn/no-unknown-classes -->
    <NodeViewContent class="edra-callout-content" />
  </div>
</NodeViewWrapper>
