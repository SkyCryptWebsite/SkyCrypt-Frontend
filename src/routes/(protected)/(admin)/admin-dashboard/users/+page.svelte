<script lang="ts">
  import { goto } from "$app/navigation";
  import * as Avatar from "$ui/avatar";
  import * as Select from "$ui/select";
  import { createColumnHelper, renderSnippet, type SortingState } from "@tanstack/svelte-table";
  import { formatDate } from "#lib/components/dashboard/format";
  import DataTable from "#lib/components/data-table/DataTable.svelte";
  import DataTableSearch from "#lib/components/data-table/DataTableSearch.svelte";
  import type { DataTableFeatures } from "#lib/components/data-table/features";
  import { useSearchParams } from "#lib/hooks/search-params.svelte.js";
  import { PAGE_SIZES, USER_FILTERS } from "#lib/shared/admin";
  import { roleLabels, UserRole } from "#lib/shared/roles";
  import { userHref } from "../links";
  import PageHeader from "../page-header.svelte";
  import StatusBadge from "../status-badge.svelte";
  import { listUsers } from "./users.remote";

  type Filter = (typeof USER_FILTERS)[number];
  const filterLabels: Record<Filter, string> = {
    all: "All users",
    staff: "All staff",
    banned: "Banned",
    [UserRole.TrialModerator]: roleLabels[UserRole.TrialModerator],
    [UserRole.Moderator]: roleLabels[UserRole.Moderator],
    [UserRole.HeadModerator]: roleLabels[UserRole.HeadModerator],
    [UserRole.Admin]: roleLabels[UserRole.Admin]
  };

  const params = useSearchParams(
    {
      page: 1,
      size: 25,
      q: "",
      filter: "all" as Filter,
      sort: "createdAt" as "createdAt" | "name",
      dir: "desc" as "asc" | "desc"
    },
    { size: PAGE_SIZES, filter: USER_FILTERS, sort: ["createdAt", "name"], dir: ["asc", "desc"] }
  );
  const args = $derived(params.current);
  const data = $derived(await listUsers(args));
  const loading = $derived($effect.pending() > 0);
  const sorting = $derived<SortingState>([{ id: args.sort, desc: args.dir === "desc" }]);

  type Row = (typeof data.rows)[number];

  const column = createColumnHelper<DataTableFeatures, Row>();
  const columns = column.columns([
    column.accessor("name", {
      header: "User",
      cell: ({ row }) => renderSnippet(userCell, row.original)
    }),
    column.accessor("role", {
      header: "Role",
      enableSorting: false,
      cell: ({ row }) => renderSnippet(roleCell, row.original)
    }),
    column.accessor("banned", {
      header: "Status",
      enableSorting: false,
      cell: ({ row }) => renderSnippet(statusCell, row.original)
    }),
    column.accessor("createdAt", {
      header: "Joined",
      cell: ({ getValue }) => formatDate(getValue())
    })
  ]);
</script>

{#snippet userCell(row: Row)}
  <div class="flex items-center gap-3">
    <Avatar.Root class="size-8">
      {#if row.image}<Avatar.Image src={row.image} alt="" />{/if}
      <Avatar.Fallback class="text-xs">{row.name.slice(0, 2).toUpperCase()}</Avatar.Fallback>
    </Avatar.Root>
    <div class="flex min-w-0 flex-col">
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="truncate font-medium underline-offset-4 hover:underline" href={userHref(row.id)}>{row.name}</a>
      <span class="truncate font-mono text-xs text-muted-foreground">{row.discordId}</span>
    </div>
  </div>
{/snippet}

{#snippet roleCell(row: Row)}
  {#if row.role === UserRole.User}
    <span class="text-muted-foreground" data-default>{roleLabels[row.role]}</span>
  {:else}
    <span class="font-medium">{roleLabels[row.role]}</span>
  {/if}
{/snippet}

{#snippet statusCell(row: Row)}
  {#if row.banned}
    <span data-wide>
      <StatusBadge
        status="banned"
        label={row.banExpires ? `Banned until ${formatDate(row.banExpires)}` : "Banned permanently"} />
    </span>
  {:else}
    <span class="text-muted-foreground" data-default>Active</span>
  {/if}
{/snippet}

<PageHeader title="Users" />

<div class="flex flex-col gap-4">
  <div class="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
    <Select.Root type="single" value={args.filter} onValueChange={(filter) => params.set({ filter: filter as Filter })}>
      <Select.Trigger class="w-full xl:w-48" aria-label="Filter users">{filterLabels[args.filter]}</Select.Trigger>
      <Select.Content>
        {#each USER_FILTERS as filter (filter)}
          <Select.Item value={filter} label={filterLabels[filter]}>{filterLabels[filter]}</Select.Item>
          {#if filter === "banned"}<Select.Separator />{/if}
        {/each}
      </Select.Content>
    </Select.Root>
    <DataTableSearch
      value={args.q}
      onSearch={(q) => params.set({ q }, { replace: true })}
      placeholder="Search name or Discord ID…"
      label="Search users" />
  </div>

  <DataTable
    caption="Users"
    {columns}
    data={data.rows}
    rowCount={data.total}
    page={args.page}
    size={args.size}
    {loading}
    {sorting}
    onSortingChange={([next]) =>
      params.set({
        sort: (next?.id as typeof args.sort) ?? "createdAt",
        dir: next && !next.desc ? "asc" : "desc"
      })
    }
    getRowId={(row) => row.id}
    corner="createdAt"
    onPageChange={(page, size, options) => params.set({ page, size }, options)}
    onRowClick={(row) => goto(userHref(row.id))}
    empty="No users match these filters."
    onClearFilters={args.q || args.filter !== "all" ? () => params.set({ q: "", filter: "all" }) : undefined} />
</div>
