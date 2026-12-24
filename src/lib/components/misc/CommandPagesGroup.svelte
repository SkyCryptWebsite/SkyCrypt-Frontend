<script lang="ts">
  import { resolve } from "$app/paths";
  import * as Command from "$ui/command";
  import InfoIcon from "@lucide/svelte/icons/info";
  import NewspaperIcon from "@lucide/svelte/icons/newspaper";
  import TrophyIcon from "@lucide/svelte/icons/trophy";

  const { closeCommand }: { closeCommand: () => void } = $props();

  const PAGES = [
    {
      href: resolve("/leaderboards"),
      label: "Leaderboards",
      icon: TrophyIcon,
      keywords: ["leaderboards", "top", "ranks", "page"]
    },
    { href: resolve("/newsroom"), label: "Newsroom", icon: NewspaperIcon, keywords: ["news", "updates", "page"] },
    { href: resolve("/(pages)/about"), label: "About", icon: InfoIcon, keywords: ["about", "team", "page"] }
  ];
</script>

<Command.Group heading="Pages">
  {#each PAGES as page (page.href)}
    <Command.LinkItem value={page.href} href={page.href} keywords={page.keywords} onSelect={closeCommand}>
      <div class="rounded-xl bg-primary/80 p-1">
        <page.icon class="size-4" />
      </div>
      {page.label}
    </Command.LinkItem>
  {/each}
</Command.Group>
