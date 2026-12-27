<script lang="ts">
  import { buttonVariants } from "$ui/button";
  import * as DropdownMenu from "$ui/dropdown-menu";
  import ChevronDown from "@lucide/svelte/icons/chevron-down";
  import { getEditor, useEditorTransaction } from "../../../tiptap";
  import Tooltip from "../Tooltip.svelte";

  const editor = getEditor();
  const transaction = useEditorTransaction(editor);

  const currentSize = () => {
    void transaction.version;
    return editor.getAttributes("textStyle").fontSize || "";
  };

  const FONT_SIZE = [
    { label: "Tiny", value: "0.7rem" },
    { label: "Smaller", value: "0.75rem" },
    { label: "Small", value: "0.9rem" },
    { label: "Default", value: "" },
    { label: "Large", value: "1.25rem" },
    { label: "Extra Large", value: "1.5rem" }
  ];

  const currentLabel = $derived.by(() => {
    const l = FONT_SIZE.find((f) => f.value === currentSize());
    if (l) return l.label.split(" ")[0];
    return "Medium";
  });
</script>

<DropdownMenu.Root>
  <Tooltip tooltip="Font Size">
    {#snippet children(props)}
      <DropdownMenu.Trigger
        {...props}
        aria-label="Font size: {currentLabel}"
        class={buttonVariants({
          variant: "ghost"
        })}>
        <span>{currentLabel}</span>
        <ChevronDown class="size-2! text-muted-foreground" />
      </DropdownMenu.Trigger>
    {/snippet}
  </Tooltip>
  <DropdownMenu.Content class="w-fit" portalProps={{ to: editor.view.dom.parentElement ?? undefined }}>
    <DropdownMenu.Label>Font Size</DropdownMenu.Label>
    {#each FONT_SIZE as fontSize (fontSize)}
      <DropdownMenu.Item
        onclick={() => {
          const chain = editor.chain().focus();
          (fontSize.value ? chain.setFontSize(fontSize.value) : chain.unsetFontSize()).run();
        }}>
        {fontSize.label}
        <DropdownMenu.Shortcut>
          {fontSize.value}
        </DropdownMenu.Shortcut>
      </DropdownMenu.Item>
    {/each}
  </DropdownMenu.Content>
</DropdownMenu.Root>
