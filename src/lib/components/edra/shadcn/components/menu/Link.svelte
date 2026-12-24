<script lang="ts">
  import { Button } from "$ui/button";
  import { Input } from "$ui/input";
  import Check from "@lucide/svelte/icons/check";
  import Copy from "@lucide/svelte/icons/copy";
  import Link from "@lucide/svelte/icons/link";
  import Edit from "@lucide/svelte/icons/pen";
  import Trash2 from "@lucide/svelte/icons/trash-2";
  import { toast } from "svelte-sonner";
  import { prefersReducedMotion } from "svelte/motion";
  import { slide } from "svelte/transition";
  import strings from "../../../strings";
  import { BubbleMenu, getEditor, useEditorState } from "../../../tiptap";
  import Tooltip from "../Tooltip.svelte";

  const editor = getEditor();

  const editorState = useEditorState({
    editor,
    selector: ({ editor }) => ({
      link: editor.getAttributes("link").href as string
    })
  });

  let isEditing = $state(false);

  let linkInput = $derived(editorState.current.link);

  function handleSubmit(e: Event) {
    e.preventDefault();
    if (!linkInput || linkInput.trim() === "") return;
    isEditing = false;
    editor.chain().focus().extendMarkRange("link").setLink({ href: linkInput }).run();
  }
</script>

<BubbleMenu
  {editor}
  shouldShow={(props) => {
    if (props.editor.isActive("link")) {
      return true;
    } else {
      isEditing = false;
      linkInput = "";
      return false;
    }
  }}
  options={{
    shift: true,
    autoPlacement: {
      allowedPlacements: ["top", "bottom"]
    },
    strategy: "absolute",
    scrollTarget: editor.view.dom.parentElement ?? window
  }}
  class="flex h-fit w-fit items-center gap-1 rounded-lg border bg-popover p-0!">
  {#if !isEditing}
    <Tooltip tooltip={strings.menu.link.open}>
      {#snippet children(props)}
        <Button
          {...props}
          variant="ghost"
          title={strings.menu.link.open}
          size="icon"
          href={editorState.current.link}
          target="_blank">
          <Link />
        </Button>
      {/snippet}
    </Tooltip>
    <Tooltip tooltip={strings.menu.link.edit}>
      {#snippet children(props)}
        <Button
          {...props}
          variant="ghost"
          size="icon"
          title={strings.menu.link.edit}
          onclick={() => {
            isEditing = true;
            editor.commands.blur();
          }}>
          <Edit />
        </Button>
      {/snippet}
    </Tooltip>
    <Tooltip tooltip={strings.menu.link.copy}>
      {#snippet children(props)}
        <Button
          {...props}
          variant="ghost"
          title={strings.menu.link.copy}
          size="icon"
          onclick={async () => {
            try {
              await navigator.clipboard.writeText(editorState.current.link);
              toast.success("Link copied.");
            } catch {
              toast.error("Couldn't copy the link.");
            }
          }}>
          <Copy />
        </Button>
      {/snippet}
    </Tooltip>
    <Tooltip tooltip={strings.menu.link.remove}>
      {#snippet children(props)}
        <Button
          {...props}
          variant="ghost"
          title={strings.menu.link.remove}
          size="icon"
          onclick={() => editor.chain().focus().extendMarkRange("link").unsetLink().run()}>
          <Trash2 />
        </Button>
      {/snippet}
    </Tooltip>
  {:else}
    <form
      transition:slide={{ axis: "x", duration: prefersReducedMotion.current ? 0 : 400 }}
      onsubmit={handleSubmit}
      class="flex w-96 items-center gap-0.5">
      <Input bind:value={linkInput} required type="url" placeholder={strings.menu.link.enterLinkPlaceholder} />
      <Tooltip tooltip={strings.menu.link.enterLinkButton}>
        {#snippet children(props)}
          <Button {...props} type="submit" size="icon">
            <Check />
          </Button>
        {/snippet}
      </Tooltip>
    </form>
  {/if}
</BubbleMenu>
