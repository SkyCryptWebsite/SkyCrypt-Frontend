<script lang="ts">
  import * as Avatar from "$ui/avatar";
  import * as DropdownMenu from "$ui/dropdown-menu";
  import * as Sidebar from "$ui/sidebar";
  import ChevronsUpDownIcon from "@lucide/svelte/icons/chevrons-up-down";
  import type { Snippet } from "svelte";

  type Props = {
    user: { name: string; image?: string | null };
    /** Locks the menu while signing out. */
    busy?: boolean;
    /** The menu items. */
    children: Snippet;
  };

  let { user, busy, children }: Props = $props();

  const sidebar = Sidebar.useSidebar();
</script>

<Sidebar.Menu>
  <Sidebar.MenuItem>
    <DropdownMenu.Root>
      <DropdownMenu.Trigger disabled={busy}>
        {#snippet child({ props })}
          <Sidebar.MenuButton
            {...props}
            size="lg"
            aria-busy={busy}
            class="transition-[width,height,padding,scale] interact:scale-95"
            aria-label="Account menu for {user.name}">
            <Avatar.Root class="size-8">
              {#if user.image}<Avatar.Image src={user.image} alt="" />{/if}
              <Avatar.Fallback>{user.name.trim().slice(0, 2).toUpperCase() || "SC"}</Avatar.Fallback>
            </Avatar.Root>
            <span
              class="min-w-0 flex-1 truncate text-start leading-tight font-medium group-data-[collapsible=icon]:hidden">
              {user.name}
            </span>
            <ChevronsUpDownIcon class="ms-auto group-data-[collapsible=icon]:hidden" />
          </Sidebar.MenuButton>
        {/snippet}
      </DropdownMenu.Trigger>
      <DropdownMenu.Content
        side={sidebar.isMobile ? "bottom" : "right"}
        align="end"
        sideOffset={4}
        class="min-w-56 whitespace-nowrap">
        {@render children()}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  </Sidebar.MenuItem>
</Sidebar.Menu>
