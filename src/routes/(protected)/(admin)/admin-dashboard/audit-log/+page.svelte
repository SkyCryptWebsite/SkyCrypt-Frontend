<script lang="ts">
  import * as Select from "$ui/select";
  import { createColumnHelper, renderComponent, renderSnippet } from "@tanstack/svelte-table";
  import { formatAgo, formatDateTime } from "#lib/components/dashboard/format";
  import DataTable from "#lib/components/data-table/DataTable.svelte";
  import DataTableSearch from "#lib/components/data-table/DataTableSearch.svelte";
  import type { DataTableFeatures } from "#lib/components/data-table/features";
  import { useSearchParams } from "#lib/hooks/search-params.svelte.js";
  import { AUDIT_ACTIONS, auditDetail, PAGE_SIZES, type AuditAction } from "#lib/shared/admin";
  import { auditActor, auditSubjectHref, auditTarget } from "../links";
  import PageHeader from "../page-header.svelte";
  import Person from "../person.svelte";
  import { listAuditLog } from "./audit-log.remote";

  const params = useSearchParams(
    { page: 1, size: 25, q: "", action: "all" as AuditAction | "all" },
    { size: PAGE_SIZES, action: ["all", ...(Object.keys(AUDIT_ACTIONS) as AuditAction[])] }
  );
  const args = $derived(params.current);
  const data = $derived(await listAuditLog(args));
  const loading = $derived($effect.pending() > 0);

  type Row = (typeof data.rows)[number];

  const column = createColumnHelper<DataTableFeatures, Row>();
  const columns = column.columns([
    column.accessor("action", { header: "Action", cell: ({ row }) => renderSnippet(actionCell, row.original) }),
    column.accessor((row) => row.target?.name, {
      id: "target",
      header: "Target",
      cell: ({ row }) => renderSnippet(targetCell, row.original)
    }),
    column.accessor((row) => row.actor?.name, {
      id: "actor",
      header: "Staff member",
      cell: ({ row }) => renderComponent(Person, { name: auditActor(row.original), image: row.original.actor?.image })
    }),
    column.accessor("note", { header: "Note", cell: ({ row }) => renderSnippet(noteCell, row.original) }),
    column.accessor("createdAt", { header: "When (UTC)", cell: ({ getValue }) => renderSnippet(whenCell, getValue()) })
  ]);
</script>

{#snippet whenCell(value: Date)}
  <span class="tabular-nums" title={formatAgo(value)}>
    {formatDateTime(value).replace(" UTC", "")}<span class="hidden @max-4xl:inline">{" "}UTC</span>
  </span>
{/snippet}

<!-- eslint-disable svelte/no-navigation-without-resolve -- Resolved in links.ts. -->
{#snippet actionCell(row: Row)}
  {const detail = $derived(auditDetail(row.action, row.details, row.createdAt))}
  {const href = $derived(auditSubjectHref(row))}
  <div class="flex flex-col">
    {#if href}
      <a class="font-medium underline-offset-4 hover:underline" {href}>{AUDIT_ACTIONS[row.action]}</a>
    {:else}
      <span class="font-medium">{AUDIT_ACTIONS[row.action]}</span>
    {/if}
    {#if detail}<span class="text-xs wrap-anywhere text-muted-foreground">{detail}</span>{/if}
  </div>
{/snippet}

{#snippet targetCell(row: Row)}
  {const target = $derived(auditTarget(row))}
  {#if target?.href}
    <a
      class="line-clamp-2 max-w-56 min-w-24 wrap-break-word whitespace-normal underline-offset-4 hover:underline"
      href={target.href}>
      {target.label}
    </a>
  {:else}
    <span
      class="line-clamp-2 max-w-56 min-w-24 wrap-break-word whitespace-normal text-muted-foreground"
      data-default={target ? undefined : ""}>
      {target?.label ?? "None"}
    </span>
  {/if}
{/snippet}
<!-- eslint-enable svelte/no-navigation-without-resolve -->

{#snippet noteCell(row: Row)}
  <p
    class="max-w-sm wrap-anywhere whitespace-normal text-muted-foreground @4xl:min-w-40"
    data-wide
    data-default={row.note ? undefined : ""}>
    {row.note}
  </p>
{/snippet}

<PageHeader title="Audit log" description="Entries can’t be edited or removed." />

<div class="flex flex-col gap-4">
  <div class="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
    <Select.Root
      type="single"
      value={args.action}
      onValueChange={(action) => params.set({ action: action as typeof args.action })}>
      <Select.Trigger class="w-full xl:w-56" aria-label="Filter by action">
        {args.action === "all" ? "All actions" : AUDIT_ACTIONS[args.action]}
      </Select.Trigger>
      <Select.Content>
        <Select.Item value="all" label="All actions">All actions</Select.Item>
        <Select.Separator />
        {#each Object.entries(AUDIT_ACTIONS) as [value, label] (value)}
          <Select.Item {value} {label}>{label}</Select.Item>
        {/each}
      </Select.Content>
    </Select.Root>
    <DataTableSearch
      value={args.q}
      onSearch={(q) => params.set({ q }, { replace: true })}
      placeholder="Search staff, users or notes…"
      label="Search the audit log" />
  </div>

  <DataTable
    caption="Audit log"
    {columns}
    data={data.rows}
    rowCount={data.total}
    page={args.page}
    size={args.size}
    {loading}
    getRowId={(row) => row.id}
    corner="createdAt"
    onPageChange={(page, size, options) => params.set({ page, size }, options)}
    empty={args.q || args.action !== "all" ? "No staff actions match these filters." : "No staff actions yet."}
    onClearFilters={args.q || args.action !== "all" ? () => params.set({ q: "", action: "all" }) : undefined} />
</div>
