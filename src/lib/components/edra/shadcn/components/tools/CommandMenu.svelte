<script lang="ts">
  import type { LucideIcon } from "$types";
  import { buttonVariants } from "$ui/button";
  import * as DropdownMenu from "$ui/dropdown-menu";
  import ChevronDown from "@lucide/svelte/icons/chevron-down";
  import type { EdraCommand } from "../../../commands";
  import { getEditor, useEditorTransaction } from "../../../tiptap";
  import Tooltip from "../Tooltip.svelte";

  interface Props {
    label: string;
    commands: EdraCommand[];
    /** Shown while none of the commands is active. */
    icon: LucideIcon;
  }
  const { label, commands, icon }: Props = $props();

  const editor = getEditor();
  const transaction = useEditorTransaction(editor);
  const active = $derived.by(() => {
    void transaction.version;
    return commands.find((command) => command.isActive?.(editor));
  });
</script>

<DropdownMenu.Root>
  <Tooltip tooltip={label}>
    {#snippet children(props)}
      {const Icon = $derived(active?.icon ?? icon)}
      <DropdownMenu.Trigger
        {...props}
        class={buttonVariants({ variant: "ghost", size: "icon", class: active && "bg-muted" })}>
        <Icon />
        <ChevronDown class="size-2! text-muted-foreground" />
      </DropdownMenu.Trigger>
    {/snippet}
  </Tooltip>
  <DropdownMenu.Content class="w-fit" portalProps={{ to: editor.view.dom.parentElement ?? undefined }}>
    <DropdownMenu.Label>{label}</DropdownMenu.Label>
    {#each commands as command (command.name)}
      <DropdownMenu.Item onclick={() => command.onClick?.(editor)}>
        <command.icon />
        {command.tooltip}
        <DropdownMenu.Shortcut>{command.shortCut}</DropdownMenu.Shortcut>
      </DropdownMenu.Item>
    {/each}
  </DropdownMenu.Content>
</DropdownMenu.Root>
