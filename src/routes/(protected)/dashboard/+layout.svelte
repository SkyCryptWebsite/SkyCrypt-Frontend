<script lang="ts">
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import * as Alert from "$ui/alert";
  import * as Breadcrumb from "$ui/breadcrumb";
  import { Button } from "$ui/button";
  import * as Sidebar from "$ui/sidebar";
  import { Spinner } from "$ui/spinner";
  import MenuButton from "#lib/components/dashboard/MenuButton.svelte";
  import PageError from "#lib/components/dashboard/PageError.svelte";
  import type { LayoutProps } from "./$types";
  import AppSidebar from "./dashboard-sidebar.svelte";
  import { pageTitles } from "./nav";

  let { children }: LayoutProps = $props();

  const pathname = $derived(page.url.pathname);
  const linkError = $derived(page.url.searchParams.get("error"));
  const linkErrors: Record<string, string> = {
    account_already_linked_to_different_user:
      "That account is already linked to another SkyCrypt user. Unlink it there first, or link a different one.",
    access_denied: "You cancelled before the account was linked."
  };
</script>

<svelte:head>
  <title>{pageTitles[pathname] ?? "Dashboard"} | SkyCrypt</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<Sidebar.Provider class="min-h-[calc(100svh-3rem)] antialiased">
  <a
    href="#dashboard-content"
    class="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-14 focus:z-50 focus:rounded-full focus:bg-background focus:px-4 focus:py-2">
    Skip to content
  </a>
  <AppSidebar />
  <main class="min-w-0 flex-1 text-pretty">
    <header
      class="flex h-16 items-center gap-4 border-b bg-sidebar px-4 sm:px-8 standard:glass standard:bg-transparent">
      <div class="md:hidden"><MenuButton label="Menu" /></div>
      <Breadcrumb.Root class="min-w-0">
        <Breadcrumb.List>
          {#if pathname === resolve("dashboard")}
            <Breadcrumb.Item><Breadcrumb.Page>Dashboard</Breadcrumb.Page></Breadcrumb.Item>
          {:else}
            <Breadcrumb.Item><Breadcrumb.Link href={resolve("dashboard")}>Dashboard</Breadcrumb.Link></Breadcrumb.Item>
            <Breadcrumb.Separator />
            <Breadcrumb.Item><Breadcrumb.Page>{pageTitles[pathname]}</Breadcrumb.Page></Breadcrumb.Item>
          {/if}
        </Breadcrumb.List>
      </Breadcrumb.Root>
    </header>
    <div
      id="dashboard-content"
      tabindex="-1"
      class="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6 outline-none sm:py-10 lg:px-0">
      {#if linkError}
        <Alert.Root variant="destructive" class="standard:glass standard:bg-transparent">
          <Alert.Title>Your account wasn’t linked</Alert.Title>
          <Alert.Description>
            {linkErrors[linkError] ?? "Something went wrong. Try linking it again."}
          </Alert.Description>
        </Alert.Root>
      {/if}
      {#key pathname}
        <svelte:boundary>
          {@render children()}
          {#snippet pending()}
            <div class="flex flex-1 items-center justify-center py-24" role="status" aria-label="Loading">
              <Spinner class="size-6 text-muted-foreground" />
            </div>
          {/snippet}
          {#snippet failed(error, reset)}
            <PageError {error} {reset} contentId="dashboard-content">
              {#if pathname !== resolve("dashboard")}
                <Button variant="outline" href={resolve("dashboard")}>Go to dashboard</Button>
              {/if}
            </PageError>
          {/snippet}
        </svelte:boundary>
      {/key}
    </div>
  </main>
</Sidebar.Provider>
