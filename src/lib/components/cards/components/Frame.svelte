<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue } from "svelte/elements";
  import type { StatsOutput } from "#lib/shared/api/orval-generated";
  import Profile from "../default/Profile.svelte";
  import Player from "./Player.svelte";

  type Props = {
    profile: StatsOutput;
    settings: { showMinecraftName?: boolean; border?: boolean; borderColor?: string };
    class: ClassValue;
    children: Snippet;
  };

  const { profile, settings, class: className, children }: Props = $props();
</script>

<!-- Background as CSS: takumi did not draw an absolutely positioned <img> here. -->
<main
  class="dark relative h-85 w-375 overflow-hidden rounded-xl"
  style="background-image: url(skycrypt-background); background-size: cover; background-position: center"
  style:border={settings.border ? `2px solid ${settings.borderColor}` : null}>
  <div class="flex h-full w-full items-start justify-start">
    <Player {profile} showMinecraftName={settings.showMinecraftName} />
    <div
      class={[
        "relative z-50 flex h-full w-full flex-col overflow-hidden rounded-xl p-2 px-4 backdrop-blur-lg backdrop-brightness-50",
        className
      ]}>
      <Profile {profile} />
      {@render children()}
    </div>
  </div>

  <footer>
    <div class="absolute bottom-4 left-4 flex items-center justify-center gap-2 text-base font-bold text-white">
      <img src="skycrypt-logo" alt="SkyCrypt" class="size-6" />
      <span>SkyCrypt</span>
    </div>
  </footer>
</main>
