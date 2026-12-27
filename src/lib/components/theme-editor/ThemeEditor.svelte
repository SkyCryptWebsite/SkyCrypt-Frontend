<script lang="ts">
  import { getInternalState, getThemeContext } from "$ctx";
  import { Button } from "$ui/button";
  import { Label } from "$ui/label";
  import * as Select from "$ui/select";
  import { Separator } from "$ui/separator";
  import * as Tabs from "$ui/tabs";
  import { Textarea } from "$ui/textarea";
  import ArrowLeftRight from "@lucide/svelte/icons/arrow-left-right";
  import Moon from "@lucide/svelte/icons/moon";
  import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
  import Sun from "@lucide/svelte/icons/sun";
  import { mode, setMode } from "mode-watcher";
  import { untrack } from "svelte";
  import { toast } from "svelte-sonner";
  import { z } from "zod/v4-mini";
  import { DEFAULT_THEME, newThemeId } from "#lib/shared/themes/defaults";
  import { mergeThemeWithDefaults, ThemeEngine } from "#lib/shared/themes/engine";
  import { partialThemeV5Schema, themeV5Schema, type ThemeModeName, type ThemeV5 } from "#lib/shared/themes/schema";
  import BackgroundSection from "./BackgroundSection.svelte";
  import ColorSection from "./ColorSection.svelte";
  import MCColorSection from "./MCColorSection.svelte";
  import ThemeActions from "./ThemeActions.svelte";

  // Zod Mini has no error messages by default.
  z.config(z.locales.en());

  const internalState = getInternalState();
  const themeContext = getThemeContext();
  let restoreMode = mode.current ?? "dark";

  function forkOf(base: ThemeV5): ThemeV5 {
    const fork = $state.snapshot(base);
    return {
      ...fork,
      metadata: { ...fork.metadata, id: newThemeId(), name: `${base.metadata.name} (Copy)`, author: "You" }
    };
  }

  function getInitialTheme(): ThemeV5 {
    const existing = themeContext.userThemes.find((theme) => theme.metadata.id === internalState.themeEditorId);
    return existing ? $state.snapshot(existing) : forkOf(themeContext.activeTheme ?? DEFAULT_THEME);
  }

  let sourceTheme = $state.raw<ThemeV5>(getInitialTheme());
  let startFrom = $state("");
  // The editable draft: assigning a new source starts it over.
  let workingTheme = $derived.deep($state.snapshot(sourceTheme));
  let editingMode = $state<ThemeModeName>(mode.current ?? "dark");
  const themeJson = $derived(JSON.stringify(workingTheme, null, 2));
  // What was typed in the code box, for as long as nothing else changes the theme. Showing the formatted JSON
  // right away would move the cursor.
  let typed = $state.raw<{ text: string; error: string | null; theme: string } | null>(null);
  const currentlyTyped = $derived(typed?.theme === themeJson ? typed : null);

  function restoreInitialTheme() {
    ThemeEngine.clearPreview();
    setMode(restoreMode);
  }

  function handleReset() {
    workingTheme = $state.snapshot(sourceTheme);
    typed = null;
  }

  async function handleSave() {
    const themeToSave = $state.snapshot(workingTheme);
    // The code box can bring in a built-in theme's id.
    if (themeContext.isFirstParty(themeToSave.metadata.id)) themeToSave.metadata.id = newThemeId();

    const result = themeV5Schema.safeParse(themeToSave);
    if (!result.success) {
      toast.error(result.error.issues[0]?.message ?? "Theme is invalid.");
      return;
    }

    await themeContext.saveTheme(result.data);
    themeContext.activeThemeId = result.data.metadata.id;
    restoreMode = mode.current ?? editingMode;
    sourceTheme = result.data;
    toast.success("Theme saved!");
  }

  /** Returns what is wrong with the JSON, if anything. */
  function applyJson(text: string): string | null {
    try {
      const parsed = JSON.parse(text);
      const full = themeV5Schema.safeParse(parsed);
      if (full.success) {
        workingTheme = full.data;
        return null;
      }

      const partial = partialThemeV5Schema.safeParse(parsed);
      if (!partial.success) return partial.error.issues[0]?.message ?? "Theme is invalid.";
      workingTheme = mergeThemeWithDefaults({
        ...partial.data,
        metadata: { ...workingTheme.metadata, ...partial.data.metadata }
      });
      return null;
    } catch (err) {
      return (err as Error).message;
    }
  }

  function handleJsonChange(text: string) {
    const error = applyJson(text);
    typed = { text, error, theme: themeJson };
  }

  function handleFork(themeId: string) {
    const base = themeContext.allThemes.find((theme) => theme.metadata.id === themeId);
    if (base) sourceTheme = forkOf(base);
  }

  function setEditingMode(nextMode: ThemeModeName) {
    editingMode = nextMode;
    setMode(nextMode);
  }

  function copyModeTo(targetMode: ThemeModeName) {
    const sourceMode: ThemeModeName = targetMode === "dark" ? "light" : "dark";
    workingTheme.modes[targetMode] = $state.snapshot(workingTheme.modes[sourceMode]);
    toast.success(`${sourceMode === "dark" ? "Dark" : "Light"} mode copied.`);
  }

  function resetCurrentMode() {
    workingTheme.modes[editingMode] = $state.snapshot(sourceTheme.modes[editingMode]);
    toast.success(`${editingMode === "dark" ? "Dark" : "Light"} mode reset.`);
  }

  $effect(() => {
    if (!internalState.themeEditorOpen) return;

    const result = themeV5Schema.safeParse(workingTheme);
    if (result.success) {
      untrack(() => {
        ThemeEngine.previewTheme(result.data);
      });
    }
  });

  $effect(() => {
    if (!internalState.themeEditorOpen) return;

    untrack(() => {
      sourceTheme = getInitialTheme();
      startFrom = "";
      typed = null;
      restoreMode = editingMode = mode.current ?? "dark";
    });
    return restoreInitialTheme;
  });
</script>

<div class="flex h-full w-full flex-col">
  <ThemeActions bind:workingTheme onReset={handleReset} onSave={handleSave} />

  <div class="mt-4 flex-1 space-y-4">
    <Separator />
    <div class="flex flex-col gap-2">
      <Label for="fork-select">Start From</Label>

      <Select.Root type="single" bind:value={startFrom} onValueChange={handleFork}>
        <Select.Trigger id="fork-select" class="w-full">
          <span>
            {themeContext.allThemes.find((theme) => theme.metadata.id === startFrom)?.metadata.name ?? "Choose a theme"}
          </span>
        </Select.Trigger>
        <Select.Content>
          {#each themeContext.allThemes as theme (theme.metadata.id)}
            <Select.Item label={theme.metadata.name} value={theme.metadata.id}></Select.Item>
          {/each}
        </Select.Content>
      </Select.Root>
    </div>

    <Tabs.Root value="visual" class="w-full">
      <Tabs.List class="w-full border bg-transparent">
        <Tabs.Trigger value="visual">Visual</Tabs.Trigger>
        <Tabs.Trigger value="code">Code (JSON)</Tabs.Trigger>
      </Tabs.List>

      <Tabs.Content value="visual" class="flex flex-col gap-4">
        <div class="flex items-center gap-1" role="group" aria-label="Mode to edit">
          <Button
            type="button"
            size="sm"
            variant={editingMode === "dark" ? "default" : "outline"}
            aria-pressed={editingMode === "dark"}
            onclick={() => setEditingMode("dark")}>
            <Moon class="size-4" />
            Dark
          </Button>
          <Button
            type="button"
            size="sm"
            variant={editingMode === "light" ? "default" : "outline"}
            aria-pressed={editingMode === "light"}
            onclick={() => setEditingMode("light")}>
            <Sun class="size-4" />
            Light
          </Button>
        </div>

        <div class="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onclick={() => copyModeTo(editingMode === "dark" ? "light" : "dark")}>
            <ArrowLeftRight class="size-4" />
            Copy {editingMode === "dark" ? "dark to light" : "light to dark"}
          </Button>
          <Button type="button" variant="outline" size="sm" onclick={resetCurrentMode}>
            <RotateCcw class="size-4" />
            Reset {editingMode}
          </Button>
        </div>

        <ColorSection bind:workingTheme {editingMode} />
        <Separator />
        <BackgroundSection bind:workingTheme {editingMode} />
        <Separator />
        <MCColorSection bind:workingTheme {editingMode} />
      </Tabs.Content>

      <Tabs.Content value="code" class="mt-4 flex flex-col gap-2">
        <Textarea
          aria-label="Theme JSON"
          value={currentlyTyped?.text ?? themeJson}
          oninput={(event) => handleJsonChange(event.currentTarget.value)}
          class="h-125 font-mono text-xs"
          spellcheck="false" />
        {#if currentlyTyped?.error}
          <div class="rounded-xl bg-destructive/10 p-3 text-xs text-destructive">Error: {currentlyTyped.error}</div>
        {/if}
      </Tabs.Content>
    </Tabs.Root>
  </div>
</div>
