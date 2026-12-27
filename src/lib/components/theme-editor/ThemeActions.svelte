<script lang="ts">
  import { Button } from "$ui/button";
  import { Input } from "$ui/input";
  import { Label } from "$ui/label";
  import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
  import Save from "@lucide/svelte/icons/save";
  import Share2 from "@lucide/svelte/icons/share-2";
  import type { ThemeV5 } from "#lib/shared/themes/schema";
  import { shareTheme } from "./share-theme";

  let {
    workingTheme = $bindable(),
    onReset,
    onSave
  }: {
    workingTheme: ThemeV5;
    onReset: () => void;
    onSave: () => void;
  } = $props();
</script>

<div class="flex flex-col gap-4 text-card-foreground">
  <h2 class="text-xl font-bold">Theme Editor</h2>

  <div class="grid grid-cols-2 gap-4">
    <div class="flex flex-col gap-2">
      <Label for="theme-name">Theme Name</Label>
      <Input
        id="theme-name"
        type="text"
        bind:value={workingTheme.metadata.name}
        placeholder="My Cool Theme"
        autocomplete="off" />
    </div>
    <div class="flex flex-col gap-2">
      <Label for="theme-author">Author</Label>
      <Input
        id="theme-author"
        type="text"
        bind:value={workingTheme.metadata.author}
        placeholder="Your Name"
        autocomplete="off" />
    </div>
  </div>

  <div class="flex gap-2">
    <Button onclick={onSave} class="flex-1">
      <Save class="size-4" />
      Save Theme
    </Button>
    <Button
      onclick={() => shareTheme(workingTheme)}
      title="Copy Share URL"
      aria-label="Copy Share URL"
      variant="outline"
      size="icon">
      <Share2 class="size-4" />
    </Button>
    <Button onclick={onReset} title="Reset Changes" aria-label="Reset Changes" variant="destructive" size="icon">
      <RotateCcw class="size-4" />
    </Button>
  </div>
</div>
