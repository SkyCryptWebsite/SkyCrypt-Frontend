<script lang="ts" generics="TData extends RowData">
  import { Button } from "$ui/button";
  import * as Empty from "$ui/empty";
  import * as Table from "$ui/table";
  import { cn } from "$utils";
  import {
    createTable,
    FlexRender,
    type ColumnDef,
    type PaginationState,
    type RowData,
    type SortingState,
    type Updater
  } from "@tanstack/svelte-table";
  import DataTablePagination from "./DataTablePagination.svelte";
  import DataTableSortButton from "./DataTableSortButton.svelte";
  import { features, type DataTableFeatures } from "./features";

  type Props = {
    columns: ColumnDef<DataTableFeatures, TData>[];
    data: TData[];
    /** Total rows on the server, across all pages. */
    rowCount: number;
    /** 1-based, matching the URL. */
    page: number;
    size: number;
    onPageChange: (page: number, size: number, options?: { replace: boolean }) => void;
    sorting?: SortingState;
    onSortingChange?: (sorting: SortingState) => void;
    getRowId?: (row: TData) => string;
    /** Mouse shortcut only; keep a focusable link or button in the row for keyboard users. */
    onRowClick?: (row: TData) => void;
    empty?: string;
    /** Shown with the empty message while filters are active. */
    onClearFilters?: () => void;
    /** Column ids to right-align, so their digits line up. */
    numeric?: string[];
    /** Column id shown unlabelled in the top corner of narrow cards, usually the date. */
    corner?: string;
    /** Dims the rows while the next page loads. */
    loading?: boolean;
    caption: string;
  };

  let {
    columns,
    data,
    rowCount,
    page,
    size,
    onPageChange,
    sorting = [],
    onSortingChange,
    getRowId,
    onRowClick,
    empty = "No results.",
    onClearFilters,
    numeric = [],
    corner,
    loading = false,
    caption
  }: Props = $props();

  const resolve = <T>(updater: Updater<T>, current: T) =>
    typeof updater === "function" ? (updater as (old: T) => T)(current) : updater;

  const table = createTable({
    features,
    get data() {
      return data;
    },
    get columns() {
      return columns;
    },
    get rowCount() {
      return rowCount;
    },
    get getRowId() {
      return getRowId && ((row: TData) => getRowId(row));
    },
    manualPagination: true,
    manualSorting: true,
    state: {
      get pagination(): PaginationState {
        return { pageIndex: page - 1, pageSize: size };
      },
      get sorting() {
        return sorting;
      }
    },
    onPaginationChange: (updater) => {
      const next = resolve(updater, { pageIndex: page - 1, pageSize: size });
      onPageChange(next.pageIndex + 1, next.pageSize);
    },
    onSortingChange: (updater) => onSortingChange?.(resolve(updater, sorting))
  });

  const pageCount = $derived(Math.max(1, Math.ceil(rowCount / size)));
  // Handling the last row of the last page, or an old link, would otherwise strand the viewer on an empty page.
  $effect(() => {
    if (page > pageCount) onPageChange(pageCount, size, { replace: true });
  });

  let region = $state<HTMLElement | null>(null);
  /** For controls that disappear or turn off once used, which would drop keyboard focus. */
  const focusResults = () => region?.focus();

  const heading = (header: unknown) => (typeof header === "string" ? header : "");
  const ariaSort = { asc: "ascending", desc: "descending" } as const;
</script>

<!-- In a narrow container each row becomes a block of labelled values. The explicit roles keep the table semantics that browsers drop
when a table's display changes. Cells marked `data-default` say nothing special, so the blocks leave them out;
`data-wide` gives a cell its own line. -->
<div class="flex flex-col gap-4">
  <div
    bind:this={region}
    tabindex="-1"
    role="region"
    aria-label={caption}
    class="@container overflow-hidden rounded-xl border bg-background/50 outline-none">
    <Table.Root role="table">
      <Table.Caption class="sr-only">{caption}</Table.Caption>
      <Table.Header
        class={cn("bg-foreground/5", onSortingChange ? "@max-4xl:block" : "@max-4xl:sr-only")}
        role="rowgroup">
        {#each table.getHeaderGroups() as headerGroup (headerGroup.id)}
          <Table.Row
            class="@max-4xl:flex @max-4xl:items-center @max-4xl:gap-3 @max-4xl:px-4 @max-4xl:before:text-xs @max-4xl:before:text-muted-foreground @max-4xl:before:content-['Sort_by']"
            role="row">
            {#each headerGroup.headers as header (header.id)}
              {const sortable = $derived(!!onSortingChange && header.column.getCanSort())}
              {const direction = $derived(header.column.getIsSorted())}
              <Table.Head
                colspan={header.colSpan}
                role="columnheader"
                aria-sort={sortable && direction ? ariaSort[direction] : undefined}
                class={cn(
                  "px-4",
                  numeric.includes(header.column.id) && "text-end",
                  sortable ? "@max-4xl:flex @max-4xl:items-center @max-4xl:px-3" : "@max-4xl:sr-only"
                )}>
                {#if sortable}
                  <DataTableSortButton
                    label={heading(header.column.columnDef.header)}
                    {direction}
                    onclick={header.column.getToggleSortingHandler() ?? (() => {})} />
                {:else if !header.isPlaceholder}
                  <FlexRender {header} />
                {/if}
              </Table.Head>
            {/each}
          </Table.Row>
        {/each}
      </Table.Header>
      <Table.Body
        class={cn("transition-opacity @max-4xl:block", loading && "opacity-60")}
        aria-busy={loading}
        role="rowgroup">
        {#each table.getRowModel().rows as row (row.id)}
          <Table.Row
            role="row"
            class={cn(
              "@max-4xl:relative @max-4xl:grid @max-4xl:grid-cols-2 @max-4xl:gap-x-4 @max-4xl:gap-y-3 @max-4xl:p-4 @max-4xl:@md:grid-cols-3 @max-4xl:@2xl:grid-cols-4",
              onRowClick && "cursor-pointer"
            )}
            onclick={(event) => {
              // Let links, buttons and menus inside the row handle their own clicks.
              if (!(event.target as HTMLElement).closest("a, button, [role=menuitem]")) onRowClick?.(row.original);
            }}>
            {#each row.getVisibleCells() as cell, index (cell.id)}
              {const label = $derived(cell.column.id === corner ? "" : heading(cell.column.columnDef.header))}
              <Table.Cell
                role="cell"
                data-label={index ? label : undefined}
                class={cn(
                  "px-4 py-3 @max-4xl:min-w-0 @max-4xl:p-0 @max-4xl:whitespace-normal @max-4xl:has-data-default:hidden @max-4xl:has-data-wide:col-span-full",
                  numeric.includes(cell.column.id) && "text-end tabular-nums @max-4xl:text-start",
                  index === 0 &&
                    (corner ? "@max-4xl:col-span-full @max-4xl:pe-32" : "@max-4xl:col-span-full @max-4xl:pe-10"),
                  index > 0 &&
                    label &&
                    "@max-4xl:leading-6 @max-4xl:before:mb-1 @max-4xl:before:block @max-4xl:before:text-xs @max-4xl:before:leading-4 @max-4xl:before:text-muted-foreground @max-4xl:before:content-[attr(data-label)]",
                  !label && "@max-4xl:absolute @max-4xl:end-3 @max-4xl:top-3",
                  cell.column.id === corner &&
                    "@max-4xl:end-4 @max-4xl:top-4.5 @max-4xl:text-xs @max-4xl:text-muted-foreground"
                )}>
                <FlexRender {cell} />
              </Table.Cell>
            {/each}
          </Table.Row>
        {:else}
          <Table.Row class="hover:bg-transparent @max-4xl:block" role="row">
            <Table.Cell colspan={columns.length} role="cell" class="@max-4xl:block">
              <Empty.Root class="gap-3 py-10 whitespace-normal">
                <Empty.Description>{empty}</Empty.Description>
                {#if onClearFilters}
                  <Button
                    variant="outline"
                    size="sm"
                    onclick={() => {
                      onClearFilters();
                      focusResults();
                    }}>
                    Clear filters
                  </Button>
                {/if}
              </Empty.Root>
            </Table.Cell>
          </Table.Row>
        {/each}
      </Table.Body>
    </Table.Root>
  </div>
  <DataTablePagination {table} {rowCount} />
</div>
