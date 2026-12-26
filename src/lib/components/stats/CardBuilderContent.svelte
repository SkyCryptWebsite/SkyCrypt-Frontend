<script module lang="ts">
  import { cardPresets, defaultPreset, type CardPreset } from "#lib/components/cards";
  import { getDefaults, settingsToParams } from "#lib/components/cards/default/schema";

  // Module state, so the choices survive closing the dialog (which unmounts this component). The dialog is never
  // server-rendered, so nothing here is shared between requests.
  let selectedPreset = $state.raw(defaultPreset);
  let settings = $state(getDefaults(defaultPreset.schema));
</script>

<script lang="ts">
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import * as Avatar from "$ui/avatar";
  import { Button } from "$ui/button";
  import * as Collapsible from "$ui/collapsible";
  import * as Item from "$ui/item";
  import { Label } from "$ui/label";
  import { Switch } from "$ui/switch";
  import ChevronDown from "@lucide/svelte/icons/chevron-down";
  import ClipboardIcon from "@lucide/svelte/icons/clipboard";
  import CodeXmlIcon from "@lucide/svelte/icons/code-xml";
  import ExternalLinkIcon from "@lucide/svelte/icons/external-link";
  import LoaderCircleIcon from "@lucide/svelte/icons/loader-circle";
  import RotateCcwIcon from "@lucide/svelte/icons/rotate-ccw";
  import type { AvatarImageLoadingStatus } from "bits-ui";
  import { Debounced } from "runed";
  import { toast } from "svelte-sonner";
  import { cn } from "#lib/shared/utils";

  let { class: className }: { class?: string } = $props();

  const imageUrl = $derived.by(() => {
    const base =
      page.url.origin +
      resolve("/stats/[ign=ign]/[[profile=profile]]/card", {
        ign: page.params.ign ?? "",
        profile: page.params.profile ?? ""
      });
    const params = settingsToParams(settings, selectedPreset.schema);
    if (selectedPreset.id !== defaultPreset.id) params.set("preset", selectedPreset.id);
    const search = params.toString();
    return search ? `${base}?${search}` : base;
  });

  const debouncedUrl = new Debounced(() => imageUrl, 2000);
  let loadingStatus: AvatarImageLoadingStatus | undefined = $state("loading");
  const isImagePending = $derived(loadingStatus === "loading" || debouncedUrl.pending);

  function selectPreset(preset: CardPreset) {
    selectedPreset = preset;
    settings = getDefaults(preset.schema);
  }

  const copy = (text: string, label: string) =>
    toast.promise(navigator.clipboard.writeText(text), {
      success: `${label} copied to clipboard!`,
      error: `Failed to copy ${label}.`
    });

  function copyBBCode() {
    const profileUrl =
      page.url.origin +
      resolve("/stats/[ign=ign]/[[profile=profile]]", {
        ign: page.params.ign ?? "",
        profile: page.params.profile ?? ""
      });
    const cacheBuster = imageUrl.includes("?") ? `&i=${Date.now()}` : `?i=${Date.now()}`;
    copy(`[URL='${profileUrl}'][IMG]${imageUrl}${cacheBuster}[/IMG][/URL]`, "BBCode");
  }
</script>

{#snippet presetCards()}
  <Collapsible.Root class="rounded-xl border p-2" open={true}>
    <Collapsible.Trigger class="group flex w-full cursor-pointer items-center gap-1 py-1">
      <ChevronDown class="size-4 transition-transform duration-200 ease-out group-data-[state=open]:-rotate-180" />
      <Label>Preset</Label>
    </Collapsible.Trigger>
    <Collapsible.Content class="flex flex-nowrap gap-2 overflow-auto pt-1">
      {#each cardPresets as preset (preset.id)}
        <Button
          onclick={() => selectPreset(preset)}
          class={cn(
            "flex h-full flex-col gap-1.5 rounded-xl border-2 p-2 transition-all",
            selectedPreset.id === preset.id
              ? "border-primary bg-primary/10"
              : "border-foreground/10 bg-foreground/5 hover:border-foreground/20 hover:bg-foreground/10"
          )}>
          {#if preset.id === "leaderboards"}
            <div class="flex h-10 w-28 items-stretch gap-1 rounded bg-foreground/5 p-1">
              <div class="w-1/4 rounded-xl bg-foreground/15"></div>
              <div class="flex flex-1 flex-col justify-between gap-px">
                <div class="h-1 w-3/4 rounded-full bg-foreground/20"></div>
                <div class="flex gap-0.5">
                  <div class="h-1 w-3 rounded-full bg-accent-2/50"></div>
                  <div class="h-1 w-3 rounded-full bg-foreground/20"></div>
                  <div class="h-1 w-3 rounded-full bg-foreground/20"></div>
                </div>
                {#each Array(2) as _, row (row)}
                  <div class="flex gap-0.5">
                    {#each Array(4) as _, i (i)}
                      <div class="h-2.5 flex-1 rounded-sm bg-primary/25"></div>
                    {/each}
                  </div>
                {/each}
              </div>
            </div>
          {:else}
            <div class="flex h-10 w-28 items-stretch gap-1 rounded bg-foreground/5 p-1">
              <div class="w-1/4 rounded-xl bg-foreground/15"></div>
              <div class="flex flex-1 flex-col justify-between gap-px">
                <div class="h-1 w-3/4 rounded-full bg-foreground/20"></div>
                <div class="flex gap-0.5">
                  <div class="h-1 flex-1 rounded-full bg-primary/30"></div>
                  <div class="h-1 flex-1 rounded-full bg-primary/20"></div>
                </div>
                <div class="h-px w-full bg-foreground/10"></div>
                <div class="flex gap-px">
                  {#each Array(5) as _, i (i)}
                    <div class="h-1 flex-1 rounded-full bg-primary/25"></div>
                  {/each}
                </div>
                <div class="flex gap-px">
                  {#each Array(2) as _, i (i)}
                    <div class="h-1 flex-1 rounded-full bg-primary/25"></div>
                  {/each}
                  {#each Array(3) as _, i (i)}
                    <div class="h-1 flex-1 rounded-full bg-primary/15"></div>
                  {/each}
                </div>
                <div class="h-px w-full bg-foreground/10"></div>
                <div class="flex gap-px">
                  {#each Array(5) as _, i (i)}
                    <div class="h-1 flex-1 rounded-full bg-primary/20"></div>
                  {/each}
                </div>
                <div class="h-0.5 w-full rounded-full bg-foreground/10"></div>
              </div>
            </div>
          {/if}
          <span class="text-xs font-semibold text-foreground/70">{preset.name}</span>
        </Button>
      {/each}
    </Collapsible.Content>
  </Collapsible.Root>
{/snippet}

{#snippet optionGroups()}
  {#each selectedPreset.schema as group (group.groupName)}
    <Collapsible.Root class="rounded-xl border p-2">
      <Collapsible.Trigger class="group flex w-full cursor-pointer items-center gap-1 py-1">
        <ChevronDown class="size-4 transition-transform duration-200 ease-out group-data-[state=open]:-rotate-180" />
        <Label>{group.groupName}</Label>
      </Collapsible.Trigger>
      <Collapsible.Content class="flex flex-col gap-1.5 pt-1.5">
        {#each group.options as option (option.key)}
          <Label for={option.key}>
            <Item.Root variant="outline">
              <Item.Content>
                <Item.Title>{option.label}</Item.Title>
              </Item.Content>
              <Item.Actions>
                {#if option.type === "checkbox"}
                  <Switch
                    id={option.key}
                    checked={settings[option.key] as boolean}
                    onCheckedChange={(checked) => (settings[option.key] = checked)} />
                {:else}
                  <input
                    type="color"
                    id={option.key}
                    value={settings[option.key] as string}
                    oninput={(e) => (settings[option.key] = e.currentTarget.value)}
                    class="size-8 cursor-pointer rounded-xl border border-foreground/10 bg-transparent" />
                {/if}
              </Item.Actions>
            </Item.Root>
          </Label>
        {/each}
      </Collapsible.Content>
    </Collapsible.Root>
  {/each}
{/snippet}

{#snippet resetButton()}
  <Button variant="destructive" onclick={() => selectPreset(selectedPreset)}>
    <RotateCcwIcon class="size-3.5" />
    Reset to Defaults
  </Button>
{/snippet}

{#snippet imagePreview()}
  <div class="flex flex-col gap-2 rounded-xl border p-2">
    <div class="flex items-center justify-between">
      <Label>Preview</Label>
      <div class="flex items-center gap-1">
        <Button variant="outline" class="text-xs" onclick={() => copy(imageUrl, "Image URL")} title="Copy Image URL">
          <ClipboardIcon class="size-3" />
          URL
        </Button>
        <Button variant="outline" class="text-xs" onclick={copyBBCode} title="Copy BBCode for Forums">
          <CodeXmlIcon class="size-3" />
          BBCode
        </Button>
        <Button
          variant="outline"
          class="text-xs"
          href={imageUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Open Image in New Tab">
          <ExternalLinkIcon class="size-3" />
          Image
        </Button>
      </div>
    </div>
    <Avatar.Root
      class="relative size-full shrink overflow-hidden rounded-xl bg-transparent after:border-none"
      bind:loadingStatus>
      {#if isImagePending}
        <div class="absolute inset-0 z-10 flex items-center justify-center">
          <LoaderCircleIcon class="size-8 animate-spin text-foreground/40" />
        </div>
      {/if}
      <Avatar.Image src={debouncedUrl.current} alt="Card preview" class="aspect-auto rounded-none object-contain" />
      <Avatar.Fallback
        class="flex aspect-75/17 w-full items-center justify-center rounded-xl text-sm text-foreground/40">
        Card Preview
      </Avatar.Fallback>
    </Avatar.Root>
  </div>
{/snippet}

<div class={cn("flex flex-col gap-4", className)}>
  {@render presetCards()}
  {@render optionGroups()}
  {@render imagePreview()}
  {@render resetButton()}
</div>
