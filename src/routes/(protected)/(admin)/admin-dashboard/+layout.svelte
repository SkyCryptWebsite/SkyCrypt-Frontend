<script lang="ts">
  import { refreshAll } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import * as Breadcrumb from "$ui/breadcrumb";
  import { Button } from "$ui/button";
  import * as Card from "$ui/card";
  import * as Sidebar from "$ui/sidebar";
  import { Spinner } from "$ui/spinner";
  import { cn } from "$utils";
  import { SESSION_EXPIRED } from "#lib/shared/error-message";
  import type { LayoutProps } from "./$types";
  import ActionButton from "./action-button.svelte";
  import AdminSidebar from "./admin-sidebar.svelte";
  import { initBreadcrumb } from "./breadcrumb.svelte.js";
  import { pageTitles } from "./nav";

  let { children }: LayoutProps = $props();
  const breadcrumb = initBreadcrumb();

  // The section is the first segment after the base, e.g. /admin-dashboard/users/123 → Users.
  const section = $derived(page.url.pathname.split("/").slice(0, 3).join("/"));
  const sectionTitle = $derived(pageTitles[section]);
  const errorTitles: Record<number, string> = {
    401: "You’re signed out",
    403: "You can’t open this page",
    404: "Not found"
  };
  const pathname = $derived(page.url.pathname);
  // SvelteKit announces the title right after navigating, while the page and its own title are still loading.
  $effect.pre(() => {
    void pathname;
    document.title = `${sectionTitle ?? "Admin"} | SkyCrypt Admin`;
  });
  let retrying = $state(false);
  const nested = $derived(pathname !== section);
</script>

<svelte:head>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<Sidebar.Provider class="min-h-[calc(100svh-3rem)] standard:has-data-[variant=inset]:bg-transparent">
  <a
    href="#admin-content"
    class="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-14 focus:z-50 focus:rounded-full focus:bg-background focus:px-4 focus:py-2">
    Skip to content
  </a>
  <!-- Its own layer: a backdrop filter on the wrapper would make the fixed sidebar scroll with the page. -->
  <div class="fixed inset-0 -z-1 standard:glass standard:glass-brightness-35" aria-hidden="true"></div>
  <AdminSidebar />
  <Sidebar.Inset class="min-w-0 border standard:bg-background/40">
    <!-- On section pages it would only repeat the title. -->
    <header class={cn("flex shrink-0 items-center gap-2 px-4 pt-4 md:px-6", !nested && "md:hidden")}>
      <Sidebar.Trigger class="-ms-1 md:hidden" />
      {#if nested && sectionTitle}
        <Breadcrumb.Root class="min-w-0">
          <Breadcrumb.List class="flex-nowrap">
            <Breadcrumb.Item class="shrink-0">
              <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
              <Breadcrumb.Link href={section}>{sectionTitle}</Breadcrumb.Link>
            </Breadcrumb.Item>
            {#if breadcrumb.title}
              <Breadcrumb.Separator />
              <Breadcrumb.Item class="min-w-0">
                <Breadcrumb.Page class="max-w-40 truncate sm:max-w-80">{breadcrumb.title}</Breadcrumb.Page>
              </Breadcrumb.Item>
            {/if}
          </Breadcrumb.List>
        </Breadcrumb.Root>
      {:else}
        <span class="text-sm font-semibold">Admin</span>
      {/if}
    </header>
    <div
      id="admin-content"
      tabindex="-1"
      class="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 p-4 outline-none md:p-6">
      {#key page.url.pathname}
        <svelte:boundary>
          {@render children()}
          {#snippet pending()}
            <div class="flex flex-1 items-center justify-center py-24" role="status" aria-label="Loading">
              <Spinner class="size-6 text-muted-foreground" />
            </div>
          {/snippet}
          {#snippet failed(error, reset)}
            {const { status, message } = $derived(error as App.Error)}
            {const permanent = $derived(status >= 400 && status < 500)}
            <Card.Root class="mx-auto w-full max-w-md rounded-xl">
              <Card.Header>
                <Card.Title>
                  <h1>{errorTitles[status] ?? "Something went wrong"}</h1>
                </Card.Title>
                <Card.Description>
                  {status === 401 ? SESSION_EXPIRED : (permanent && message) || "This page couldn’t be loaded."}
                </Card.Description>
              </Card.Header>
              <Card.Footer class="flex-wrap gap-2">
                {#if status === 401}<Button href={resolve("login")} target="_blank">Sign in</Button>{/if}
                {#if !permanent || status === 401}
                  <ActionButton
                    busy={retrying}
                    variant={status === 401 ? "outline" : "default"}
                    onclick={async () => {
                      // Resetting alone shows the failed response again while it is still cached.
                      retrying = true;
                      await refreshAll().finally(() => (retrying = false));
                      reset();
                      document.getElementById("admin-content")?.focus();
                    }}>
                    Try again
                  </ActionButton>
                {/if}
                {#if nested && sectionTitle}
                  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
                  <Button variant="outline" href={section}>Back to {sectionTitle}</Button>
                {/if}
                <Button variant="outline" href={resolve("admin-dashboard")}>Go to overview</Button>
              </Card.Footer>
            </Card.Root>
          {/snippet}
        </svelte:boundary>
      {/key}
    </div>
  </Sidebar.Inset>
</Sidebar.Provider>
