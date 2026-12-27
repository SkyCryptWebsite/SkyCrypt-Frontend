<script lang="ts">
  import { Button } from "$ui/button";
  import { Input } from "$ui/input";
  import * as Popover from "$ui/popover";
  import * as Tabs from "$ui/tabs";
  import AudioLines from "@lucide/svelte/icons/audio-lines";
  import CodeXml from "@lucide/svelte/icons/code-xml";
  import Image from "@lucide/svelte/icons/image";
  import Video from "@lucide/svelte/icons/video";
  import { type NodeViewProps } from "@tiptap/core";
  import { NodeViewWrapper } from "../../tiptap";

  const { editor, node, extension, getPos }: NodeViewProps = $props();

  const types = {
    audio: {
      icon: AudioLines,
      text: "Insert An Audio File",
      insert: (src: string) => editor.chain().focus().setAudio({ src }).run()
    },
    video: {
      icon: Video,
      text: "Insert An Video File",
      insert: (src: string) => editor.chain().focus().setVideo({ src }).run()
    },
    image: {
      icon: Image,
      text: "Insert An Image File",
      insert: (src: string) => editor.chain().focus().setImage({ src }).run()
    },
    iframe: {
      icon: CodeXml,
      text: "Insert An IFrame",
      insert: (src: string) => editor.chain().focus().setIframe({ src }).run()
    }
  };

  let open = $state(false);
  // Pasted HTML can leave the type out.
  const mediaType = $derived((node.attrs.mediaType in types ? node.attrs.mediaType : "image") as keyof typeof types);
  const media = $derived(types[mediaType]);
  let url = $state("");
  let files = $state<FileList | undefined>();

  /** The link tab inserts at the selection, so the placeholder has to be selected to be replaced. */
  function selectPlaceholder(isOpen: boolean) {
    const pos = getPos();
    if (isOpen && pos !== undefined) editor.commands.setNodeSelection(pos);
  }

  function handleLinkSubmit(e: SubmitEvent) {
    e.preventDefault();
    media.insert(url);
  }

  async function handleFileSubmit(e: SubmitEvent) {
    e.preventDefault();
    const file = files?.[0];
    if (!file) return;
    open = false;
    try {
      const src: string = await extension.options.onUpload(file);
      const pos = getPos();
      // The placeholder can be moved or deleted during the upload.
      editor.commands.insertContentAt(
        pos === undefined ? editor.state.selection : { from: pos, to: pos + node.nodeSize },
        { type: mediaType, attrs: { src } },
        { updateSelection: false }
      );
    } catch {
      // onUpload already shows the error.
    }
  }
</script>

<NodeViewWrapper class="my-2 w-full!">
  <Popover.Root bind:open onOpenChange={selectPlaceholder}>
    <Popover.Trigger
      class="flex min-h-14 w-full items-center gap-2 rounded-lg border border-dashed bg-muted/30 p-4 transition-colors hover:bg-muted/50">
      <media.icon class="size-4 text-muted-foreground" />
      <span class="text-sm text-muted-foreground" contenteditable={false}>{media.text}</span>
    </Popover.Trigger>
    <Popover.Content>
      <Tabs.Root value="link" class="w-full">
        <Tabs.List>
          <Tabs.Trigger value="link">Link</Tabs.Trigger>
          {#if mediaType !== "iframe"}
            <Tabs.Trigger value="file">File</Tabs.Trigger>
          {/if}
        </Tabs.List>
        <Tabs.Content value="link">
          <form class="flex flex-col gap-2" onsubmit={handleLinkSubmit}>
            <Input
              type="url"
              bind:value={url}
              required
              pattern="https://.*"
              title="A link that starts with https://"
              aria-label="Link to the {mediaType}" />
            <Button type="submit" class="capitalize">Insert {mediaType}</Button>
          </form>
        </Tabs.Content>
        {#if mediaType !== "iframe"}
          <Tabs.Content value="file">
            <form class="flex flex-col gap-2" onsubmit={handleFileSubmit}>
              <Input type="file" bind:files aria-label="{mediaType} file" />
              <Button type="submit" class="capitalize">Insert {mediaType}</Button>
            </form>
          </Tabs.Content>
        {/if}
      </Tabs.Root>
    </Popover.Content>
  </Popover.Root>
</NodeViewWrapper>
