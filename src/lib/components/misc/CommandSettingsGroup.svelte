<script lang="ts">
  import { getInternalState, getPreferences } from "$ctx";
  import type { LucideIcon } from "$types";
  import * as Command from "$ui/command";
  import Fan from "@lucide/svelte/icons/fan";
  import Keyboard from "@lucide/svelte/icons/keyboard";
  import ListOrdered from "@lucide/svelte/icons/list-ordered";
  import PackageOpen from "@lucide/svelte/icons/package-open";
  import PaintBucket from "@lucide/svelte/icons/paint-bucket";
  import Pickaxe from "@lucide/svelte/icons/pickaxe";
  import Sparkle from "@lucide/svelte/icons/sparkle";
  import { SettingsTab } from "#lib/components/header/types";

  type SettingsItem = { value: string; label: string; keywords: string[]; icon: LucideIcon } & (
    | { tab: SettingsTab }
    | { preferenceKey: "performanceMode" | "showGlint" | "mctooltip" }
  );

  const { closeCommand }: { closeCommand: () => void } = $props();

  const preferences = getPreferences();
  const internalState = getInternalState();

  function handleSettingTab(tab: SettingsTab) {
    internalState.settingsTab = tab;
    closeCommand();
    internalState.settingsOpen = true;
  }

  const SETTINGS_ITEMS: SettingsItem[] = [
    {
      value: "packs",
      icon: PackageOpen,
      keywords: ["packs", "change", "settings"],
      label: "Change Packs",
      tab: SettingsTab.Packs
    },
    {
      value: "themes",
      icon: PaintBucket,
      keywords: ["themes", "change", "settings"],
      label: "Change Theme",
      tab: SettingsTab.Themes
    },
    {
      value: "section-order",
      icon: ListOrdered,
      keywords: ["order", "change", "section", "settings"],
      label: "Change Section Order",
      tab: SettingsTab.Order
    },
    {
      value: "keybind",
      icon: Keyboard,
      keywords: ["keybind", "misc", "change", "command", "settings"],
      label: "Change Command Keybind",
      tab: SettingsTab.Misc
    },
    {
      value: "performance-mode",
      icon: Fan,
      preferenceKey: "performanceMode",
      label: "Toggle Performance Mode",
      keywords: ["performance", "mode", "toggle", "settings"]
    },
    {
      value: "glint",
      icon: Sparkle,
      preferenceKey: "showGlint",
      label: "Toggle Glint",
      keywords: ["glint", "toggle", "settings"]
    },
    {
      value: "mctooltip",
      icon: Pickaxe,
      preferenceKey: "mctooltip",
      label: "Toggle Minecraft-style Tooltips",
      keywords: ["mctooltip", "minecraft", "tooltip", "toggle", "settings"]
    }
  ];
</script>

<Command.Group heading="Settings">
  {#each SETTINGS_ITEMS as item (item.value)}
    <Command.Item
      value={item.value}
      keywords={item.keywords}
      disabled={item.value === "performance-mode" && preferences.performanceModeForced}
      onSelect={() => {
        if ("tab" in item) {
          handleSettingTab(item.tab);
        } else {
          preferences[item.preferenceKey] = !preferences[item.preferenceKey];
          closeCommand();
        }
      }}>
      <div class="rounded-xl bg-primary/80 p-1">
        {#if item.value === "performance-mode"}
          <Fan
            class="size-4 data-[performance=false]:animate-spin-slow data-[performance=true]:animate-spin"
            data-performance={preferences.performanceMode} />
        {:else}
          <item.icon class="size-4" />
        {/if}
      </div>
      {item.value === "performance-mode" && preferences.performanceModeForced ? "Performance Mode Locked" : item.label}
    </Command.Item>
  {/each}
</Command.Group>
