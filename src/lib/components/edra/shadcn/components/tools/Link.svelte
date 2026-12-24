<script lang="ts">
  import { buttonVariants, Button } from "$ui/button";
  import { Input } from "$ui/input";
  import * as Popover from "$ui/popover";
  import Check from "@lucide/svelte/icons/check";
  import ChevronDown from "@lucide/svelte/icons/chevron-down";
  import Link from "@lucide/svelte/icons/link-2";
  import { getEditor, useEditorTransaction } from "../../../tiptap";
  import Tooltip from "../Tooltip.svelte";

  let open = $state(false);

  let value = $state<string>();
  const editor = getEditor();
  const transaction = useEditorTransaction(editor);
  function isActive() {
    void transaction.version;
    return editor.isActive("link");
  }

  function handleSubmit(e: Event) {
    e.preventDefault();
    if (value === undefined || value.trim() === "") return;
    editor.chain().focus().setLink({ href: value }).run();
    value = undefined;
    open = false;
  }
</script>

<Popover.Root bind:open>
  <Tooltip tooltip="Link">
    {#snippet children(props)}
      <Popover.Trigger
        {...props}
        class={buttonVariants({ variant: "ghost", size: "icon", class: isActive() ? "bg-muted" : "" })}>
        <Link />
        <ChevronDown class="size-2! text-muted-foreground" />
      </Popover.Trigger>
    {/snippet}
  </Tooltip>
  <Popover.Content
    portalProps={{ to: document.getElementById("nota-editor") ?? undefined }}
    class="h-fit w-80 rounded-lg p-0!">
    <form class="flex items-center gap-0.5" onsubmit={handleSubmit}>
      <Input placeholder="Type or paste a link..." bind:value required type="url" />
      <Tooltip tooltip="Insert link">
        {#snippet children(props)}
          <Button {...props} type="submit" size="icon">
            <Check />
          </Button>
        {/snippet}
      </Tooltip>
    </form>
  </Popover.Content>
</Popover.Root>
