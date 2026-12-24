<script lang="ts">
  import { afterNavigate } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import * as Avatar from "$ui/avatar";
  import * as DropdownMenu from "$ui/dropdown-menu";
  import * as Sidebar from "$ui/sidebar";
  import { Skeleton } from "$ui/skeleton";
  import { Spinner } from "$ui/spinner";
  import ChevronsUpDownIcon from "@lucide/svelte/icons/chevrons-up-down";
  import ExternalLinkIcon from "@lucide/svelte/icons/external-link";
  import LogOutIcon from "@lucide/svelte/icons/log-out";
  import ShieldIcon from "@lucide/svelte/icons/shield";
  import { API_DOCS_URL } from "#lib/shared/constants/developer";
  import { signOut } from "#lib/shared/sign-out";
  import { getDashboard } from "./dashboard.remote";
  import { developerItems, navItems } from "./nav";

  const sidebar = Sidebar.useSidebar();
  let signingOut = $state(false);

  afterNavigate(() => sidebar.setOpenMobile(false));

  async function handleSignOut() {
    signingOut = true;
    if (!(await signOut())) signingOut = false;
  }
</script>

{#snippet navItem(item: (typeof navItems)[number])}
  {const active = $derived(page.url.pathname === item.url)}
  <Sidebar.MenuItem>
    <Sidebar.MenuButton
      isActive={active}
      tooltipContent={item.title}
      class="transition-[width,height,padding,scale] max-md:h-11 data-active:bg-foreground/10 data-active:hover:bg-foreground/10 interact:scale-95">
      {#snippet child({ props })}
        <!-- eslint-disable svelte/no-navigation-without-resolve -->
        <a href={item.url} aria-current={active ? "page" : undefined} {...props}>
          <item.icon />
          <span>{item.title}</span>
        </a>
        <!-- eslint-enable svelte/no-navigation-without-resolve -->
      {/snippet}
    </Sidebar.MenuButton>
  </Sidebar.MenuItem>
{/snippet}

<Sidebar.Root
  collapsible="icon"
  class="top-12 h-[calc(100svh-3rem)] bg-sidebar p-2 standard:glass standard:bg-transparent">
  <Sidebar.Header class="flex-row items-center justify-between ps-4 group-data-[collapsible=icon]:ps-2">
    <span class="text-xl font-bold group-data-[collapsible=icon]:hidden">Dashboard</span>
    <Sidebar.Trigger
      class="transition-[scale] hover:bg-foreground/5 max-md:hidden dark:hover:bg-foreground/5 interact:scale-95" />
  </Sidebar.Header>

  <Sidebar.Content>
    <Sidebar.Group>
      <Sidebar.GroupContent>
        <Sidebar.Menu>
          {#each navItems as item (item.url)}
            {@render navItem(item)}
          {/each}
        </Sidebar.Menu>
      </Sidebar.GroupContent>
    </Sidebar.Group>
    <svelte:boundary>
      {#if (await getDashboard()).user.developerMode}
        <Sidebar.Group>
          <Sidebar.GroupLabel>Developer</Sidebar.GroupLabel>
          <Sidebar.GroupContent>
            <Sidebar.Menu>
              {#each developerItems as item (item.url)}
                {@render navItem(item)}
              {/each}
              <Sidebar.MenuItem>
                <Sidebar.MenuButton
                  tooltipContent="API docs"
                  class="transition-[width,height,padding,scale] max-md:h-11 interact:scale-95">
                  {#snippet child({ props })}
                    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
                    <a href={API_DOCS_URL} target="_blank" rel="noopener" {...props}>
                      <ExternalLinkIcon />
                      <span>API docs<span class="sr-only">{" "}(opens in a new tab)</span></span>
                    </a>
                  {/snippet}
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            </Sidebar.Menu>
          </Sidebar.GroupContent>
        </Sidebar.Group>
      {/if}
      {#snippet pending()}{/snippet}
      {#snippet failed()}{/snippet}
    </svelte:boundary>
  </Sidebar.Content>

  <Sidebar.Footer>
    <svelte:boundary>
      {const { user } = $derived(await getDashboard())}
      <Sidebar.Menu>
        <Sidebar.MenuItem>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger disabled={signingOut}>
              {#snippet child({ props })}
                <Sidebar.MenuButton
                  {...props}
                  size="lg"
                  class="transition-[width,height,padding,scale] interact:scale-95"
                  aria-label={`Account menu for ${user.name}`}
                  aria-busy={signingOut}>
                  <Avatar.Root class="size-8">
                    {#if user.image}
                      <Avatar.Image src={user.image} alt="" />
                    {/if}
                    <Avatar.Fallback>{user.name.trim().slice(0, 2).toUpperCase() || "SC"}</Avatar.Fallback>
                  </Avatar.Root>
                  <div class="grid min-w-0 flex-1 text-left group-data-[collapsible=icon]:hidden">
                    <span class="truncate font-medium">{user.name}</span>
                  </div>
                  <ChevronsUpDownIcon class="ml-auto group-data-[collapsible=icon]:hidden" />
                </Sidebar.MenuButton>
              {/snippet}
            </DropdownMenu.Trigger>
            <DropdownMenu.Content
              side={sidebar.isMobile ? "bottom" : "right"}
              align="end"
              sideOffset={4}
              class="min-w-56">
              <DropdownMenu.Group>
                {#if user.staff}
                  <DropdownMenu.Item>
                    {#snippet child({ props })}
                      <a {...props} href={resolve("admin-dashboard")}><ShieldIcon />Admin dashboard</a>
                    {/snippet}
                  </DropdownMenu.Item>
                {/if}
                <DropdownMenu.Item disabled={signingOut} onSelect={handleSignOut}>
                  {#if signingOut}
                    <Spinner />
                  {:else}
                    <LogOutIcon />
                  {/if}
                  {signingOut ? "Signing out…" : "Sign out"}
                </DropdownMenu.Item>
              </DropdownMenu.Group>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </Sidebar.MenuItem>
      </Sidebar.Menu>
      {#snippet pending()}
        <Skeleton class="h-14 w-full" role="status" aria-label="Loading account menu" />
      {/snippet}
      {#snippet failed()}{/snippet}
    </svelte:boundary>
  </Sidebar.Footer>
  <Sidebar.Rail />
</Sidebar.Root>
