<script lang="ts">
  import { afterNavigate, refreshAll } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import * as Avatar from "$ui/avatar";
  import { Button } from "$ui/button";
  import * as DropdownMenu from "$ui/dropdown-menu";
  import * as Sidebar from "$ui/sidebar";
  import { Skeleton } from "$ui/skeleton";
  import ArrowLeftIcon from "@lucide/svelte/icons/arrow-left";
  import ChevronsUpDownIcon from "@lucide/svelte/icons/chevrons-up-down";
  import { roleLabels } from "#lib/shared/roles";
  import { getOverview, getStaffContext } from "./admin.remote";
  import { ADMIN_BASE, navGroups } from "./nav";

  const sidebar = Sidebar.useSidebar();
  // The sidebar stays mounted and keeps the overview cached, so counts and activity would go stale while browsing.
  afterNavigate(({ from, to }) => {
    if (!from || from.url.pathname === to?.url.pathname) return;
    sidebar.setOpenMobile(false);
    void getOverview().refresh();
  });

  /** Keeps the last value, so a failed refresh doesn't take the menu away. */
  const staffContext = () => getStaffContext().current ?? getStaffContext();

  const isActive = (url: string) =>
    url === ADMIN_BASE ? page.url.pathname === url : page.url.pathname.startsWith(url);
</script>

<Sidebar.Root
  variant="inset"
  collapsible="icon"
  class="top-12 h-[calc(100svh-3rem)] standard:**:data-[slot=sidebar-inner]:bg-transparent">
  <Sidebar.Header class="flex-row items-center justify-between ps-4 group-data-[collapsible=icon]:ps-2">
    <span class="text-xl font-bold group-data-[collapsible=icon]:hidden">Admin</span>
    <Sidebar.Trigger
      class="transition-[scale] hover:bg-foreground/5 max-md:hidden dark:hover:bg-foreground/5 interact:scale-95" />
  </Sidebar.Header>

  <Sidebar.Content>
    <svelte:boundary>
      {const { permissions } = $derived(await staffContext())}
      <!-- Not awaited: a failed refresh would take the navigation, and with it the whole page, down. -->
      {const overview = $derived(getOverview().current)}
      {#each navGroups as group (group.label)}
        {const items = $derived(group.items.filter((item) => !("requires" in item) || permissions[item.requires]))}
        {#if items.length}
          <Sidebar.Group>
            {#if group.label}<Sidebar.GroupLabel>{group.label}</Sidebar.GroupLabel>{/if}
            <Sidebar.GroupContent>
              <Sidebar.Menu>
                {#each items as item (item.url)}
                  {const count = $derived("pending" in item ? overview?.[item.pending].reviewable : 0)}
                  <Sidebar.MenuItem>
                    <Sidebar.MenuButton
                      isActive={isActive(item.url)}
                      tooltipContent={item.title}
                      class="transition-[width,height,padding,scale] data-active:bg-foreground/10 data-active:hover:bg-foreground/10 interact:scale-95">
                      {#snippet child({ props })}
                        <!-- eslint-disable svelte/no-navigation-without-resolve -->
                        <a href={item.url} aria-current={isActive(item.url) ? "page" : undefined} {...props}>
                          <item.icon />
                          <span>{item.title}</span>
                        </a>
                        <!-- eslint-enable svelte/no-navigation-without-resolve -->
                      {/snippet}
                    </Sidebar.MenuButton>
                    {#if count}
                      <Sidebar.MenuBadge
                        class="top-1/2! -translate-y-1/2 bg-status-waiting/15 text-status-waiting tabular-nums">
                        {count}<span class="sr-only">{" "}to review</span>
                      </Sidebar.MenuBadge>
                    {/if}
                  </Sidebar.MenuItem>
                {/each}
              </Sidebar.Menu>
            </Sidebar.GroupContent>
          </Sidebar.Group>
        {/if}
      {/each}
      {#snippet pending()}
        <div class="flex flex-col gap-2 p-2" role="status" aria-label="Loading navigation">
          {#each Array.from({ length: 6 }, (_, index) => index) as index (index)}
            <Sidebar.MenuSkeleton showIcon />
          {/each}
        </div>
      {/snippet}
      {#snippet failed(_, reset)}
        <div class="flex flex-col items-start gap-2 p-4 text-sm text-muted-foreground">
          The menu couldn’t be loaded.
          <Button
            variant="outline"
            size="sm"
            onclick={async () => {
              await refreshAll();
              reset();
            }}>
            Try again
          </Button>
        </div>
      {/snippet}
    </svelte:boundary>
  </Sidebar.Content>

  <Sidebar.Footer>
    <svelte:boundary>
      {const { user } = $derived(await staffContext())}
      <Sidebar.Menu>
        <Sidebar.MenuItem>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger>
              {#snippet child({ props })}
                <Sidebar.MenuButton
                  {...props}
                  size="lg"
                  class="transition-[width,height,padding,scale] interact:scale-95">
                  <Avatar.Root class="size-8">
                    {#if user.image}<Avatar.Image src={user.image} alt="" />{/if}
                    <Avatar.Fallback>{user.name.slice(0, 2).toUpperCase()}</Avatar.Fallback>
                  </Avatar.Root>
                  <div class="grid flex-1 text-start text-sm leading-tight">
                    <span class="truncate font-medium">{user.name}</span>
                    <span class="truncate text-xs text-muted-foreground">{roleLabels[user.role]}</span>
                  </div>
                  <ChevronsUpDownIcon class="ms-auto size-4" />
                </Sidebar.MenuButton>
              {/snippet}
            </DropdownMenu.Trigger>
            <DropdownMenu.Content
              side={sidebar.isMobile ? "bottom" : "right"}
              align="end"
              sideOffset={4}
              class="min-w-56 whitespace-nowrap">
              <DropdownMenu.Item>
                {#snippet child({ props })}
                  <a {...props} href={resolve("dashboard")}><ArrowLeftIcon />Back to your dashboard</a>
                {/snippet}
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </Sidebar.MenuItem>
      </Sidebar.Menu>
      {#snippet pending()}
        <Skeleton class="h-12 w-full" role="status" aria-label="Loading account" />
      {/snippet}
      {#snippet failed()}{/snippet}
    </svelte:boundary>
  </Sidebar.Footer>
  <Sidebar.Rail />
</Sidebar.Root>
