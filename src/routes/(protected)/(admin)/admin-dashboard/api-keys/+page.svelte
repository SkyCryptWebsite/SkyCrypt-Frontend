<script lang="ts">
  import { goto } from "$app/navigation";
  import { Button } from "$ui/button";
  import * as DropdownMenu from "$ui/dropdown-menu";
  import EllipsisIcon from "@lucide/svelte/icons/ellipsis";
  import { createColumnHelper, renderComponent, renderSnippet } from "@tanstack/svelte-table";
  import { formatAgo, formatDateTime, formatNumber } from "#lib/components/dashboard/format";
  import DataTable from "#lib/components/data-table/DataTable.svelte";
  import DataTableSearch from "#lib/components/data-table/DataTableSearch.svelte";
  import type { DataTableFeatures } from "#lib/components/data-table/features";
  import FilterPills from "#lib/components/data-table/FilterPills.svelte";
  import { useSearchParams } from "#lib/hooks/search-params.svelte.js";
  import { PAGE_SIZES } from "#lib/shared/admin";
  import { keyHref, userHref } from "../links";
  import PageHeader from "../page-header.svelte";
  import Person from "../person.svelte";
  import StatusBadge from "../status-badge.svelte";
  import { listApiKeys } from "./api-keys.remote";
  import KeyActionDialog, { type KeyAction } from "./key-action-dialog.svelte";

  const states = ["all", "enabled", "disabled"] as const;
  const params = useSearchParams(
    { page: 1, size: 25, q: "", state: "all" as (typeof states)[number] },
    { size: PAGE_SIZES, state: states }
  );
  const args = $derived(params.current);
  const data = $derived(await listApiKeys(args));
  const loading = $derived($effect.pending() > 0);

  type Row = (typeof data.rows)[number];
  let action = $state.raw<KeyAction | null>(null);
  const open = (kind: KeyAction["kind"], row: Row) => (action = { kind, key: row, ownerName: row.user.name });

  const column = createColumnHelper<DataTableFeatures, Row>();
  const columns = column.columns([
    column.accessor("start", { header: "Key", cell: ({ row }) => renderSnippet(keyCell, row.original) }),
    column.accessor((row) => row.user.name, {
      id: "owner",
      header: "Owner",
      cell: ({ row }) => renderSnippet(ownerCell, row.original)
    }),
    column.accessor("enabled", {
      header: "Status",
      cell: ({ getValue }) => renderComponent(StatusBadge, { status: getValue() ? "enabled" : "disabled" })
    }),
    column.accessor("rateLimitMax", {
      header: "Rate limit",
      cell: ({ row: { original } }) =>
        original.rateLimitMax && original.rateLimitTimeWindow
          ? `${formatNumber(original.rateLimitMax)} / ${original.rateLimitTimeWindow / 60_000} min`
          : "None"
    }),
    column.accessor("requestCount", { header: "Requests", cell: ({ getValue }) => formatNumber(getValue() ?? 0) }),
    column.accessor("lastRequest", {
      header: "Last used",
      cell: ({ getValue }) => renderSnippet(usedCell, getValue())
    }),
    column.display({ id: "actions", cell: ({ row }) => renderSnippet(actionsCell, row.original) })
  ]);
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- Resolved in links.ts. -->
{#snippet keyCell(row: Row)}
  <div class="flex flex-col">
    <a class="font-medium underline-offset-4 hover:underline" href={keyHref(row.id)}>
      {row.projectName ?? "No access request"}
    </a>
    <span class="font-mono text-xs text-muted-foreground">{row.start}…</span>
  </div>
{/snippet}

{#snippet ownerCell(row: Row)}
  <a class="inline-flex max-w-full underline-offset-4 hover:underline" href={userHref(row.user.id)}>
    <Person name={row.user.name} image={row.user.image} />
  </a>
{/snippet}

{#snippet usedCell(value: Date | null)}
  {#if value}
    <span title={formatDateTime(value)}>{formatAgo(value)}</span>
  {:else}
    <span class="text-muted-foreground">Never</span>
  {/if}
{/snippet}

{#snippet actionsCell(row: Row)}
  {#if row.manageable}
    <div class="flex justify-end">
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          {#snippet child({ props })}
            <Button {...props} variant="ghost" size="icon-sm" aria-label="Actions for key {row.start}">
              <EllipsisIcon />
            </Button>
          {/snippet}
        </DropdownMenu.Trigger>
        <DropdownMenu.Content align="end">
          <DropdownMenu.Item onSelect={() => goto(keyHref(row.id))}>Open details</DropdownMenu.Item>
          <DropdownMenu.Item onSelect={() => open("limit", row)}>Set rate limit</DropdownMenu.Item>
          {#if row.enabled}
            <DropdownMenu.Separator />
            <DropdownMenu.Item variant="destructive" onSelect={() => open("disable", row)}>
              Disable key
            </DropdownMenu.Item>
          {:else if row.canEnable}
            <DropdownMenu.Separator />
            <DropdownMenu.Item onSelect={() => open("enable", row)}>Enable key</DropdownMenu.Item>
          {/if}
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    </div>
  {/if}
{/snippet}
<!-- eslint-enable svelte/no-navigation-without-resolve -->

<PageHeader
  title="API keys"
  description="Disabling a key revokes the owner’s access until a new request is approved." />

<div class="flex flex-col gap-4">
  <div class="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
    <FilterPills
      options={states}
      value={args.state}
      onSelect={(state) => params.set({ state })}
      label="Filter by status" />
    <DataTableSearch
      value={args.q}
      onSearch={(q) => params.set({ q }, { replace: true })}
      placeholder="Search owners, projects or keys…"
      label="Search API keys" />
  </div>

  <DataTable
    caption="API keys"
    {columns}
    data={data.rows}
    rowCount={data.total}
    page={args.page}
    size={args.size}
    {loading}
    numeric={["rateLimitMax", "requestCount"]}
    getRowId={(row) => row.id}
    onRowClick={(row) => goto(keyHref(row.id))}
    onPageChange={(page, size, options) => params.set({ page, size }, options)}
    empty={args.q || args.state !== "all" ? "No API keys match these filters." : "No API keys yet."}
    onClearFilters={args.q || args.state !== "all" ? () => params.set({ q: "", state: "all" }) : undefined} />
</div>

<KeyActionDialog bind:action updates={[listApiKeys(args)]} />
