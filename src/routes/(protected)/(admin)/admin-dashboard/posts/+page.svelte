<script lang="ts">
  import { goto } from "$app/navigation";
  import { Button } from "$ui/button";
  import { Spinner } from "$ui/spinner";
  import PinIcon from "@lucide/svelte/icons/pin";
  import PlusIcon from "@lucide/svelte/icons/plus";
  import { createColumnHelper, renderComponent, renderSnippet } from "@tanstack/svelte-table";
  import { toast } from "svelte-sonner";
  import { formatAgo, formatDateTime } from "#lib/components/dashboard/format";
  import DataTable from "#lib/components/data-table/DataTable.svelte";
  import DataTableSearch from "#lib/components/data-table/DataTableSearch.svelte";
  import type { DataTableFeatures } from "#lib/components/data-table/features";
  import FilterPills from "#lib/components/data-table/FilterPills.svelte";
  import { POST_TYPE_LABELS } from "#lib/components/newsroom/TypeBadge.svelte";
  import { useSearchParams } from "#lib/hooks/search-params.svelte.js";
  import { PAGE_SIZES } from "#lib/shared/admin";
  import { errorMessage } from "#lib/shared/error-message";
  import { POST_FILTERS } from "#lib/shared/newsroom";
  import { postHref } from "../links";
  import PageHeader from "../page-header.svelte";
  import Person, { profilePerson } from "../person.svelte";
  import PostStatus from "./post-status.svelte";
  import { createPost, listPosts } from "./posts.remote";

  const params = useSearchParams(
    { page: 1, size: 25, q: "", status: "all" as (typeof POST_FILTERS)[number] },
    { size: PAGE_SIZES, status: POST_FILTERS }
  );
  const args = $derived(params.current);
  const data = $derived(await listPosts(args));
  const loading = $derived($effect.pending() > 0);
  let creating = $state(false);

  type Row = (typeof data.rows)[number];

  const column = createColumnHelper<DataTableFeatures, Row>();
  const columns = column.columns([
    column.accessor("title", { header: "Title", cell: ({ row }) => renderSnippet(titleCell, row.original) }),
    column.accessor("type", { header: "Category", cell: ({ getValue }) => POST_TYPE_LABELS[getValue()] }),
    column.accessor("status", {
      header: "Status",
      cell: ({ row }) => renderComponent(PostStatus, { ...row.original, showDate: true })
    }),
    column.accessor("authorId", {
      header: "Author",
      cell: ({ row }) => renderComponent(Person, profilePerson(row.original.author))
    }),
    column.accessor("updatedAt", { header: "Last edited", cell: ({ getValue }) => renderSnippet(dateCell, getValue()) })
  ]);

  async function newPost() {
    creating = true;
    try {
      await goto(postHref(await createPost()));
    } catch (error) {
      toast.error(errorMessage(error, "Unable to create a post. Please try again."));
    } finally {
      creating = false;
    }
  }
</script>

{#snippet titleCell(row: Row)}
  <div class="flex max-w-xs min-w-0 flex-col whitespace-normal xl:max-w-lg">
    <span class="flex min-w-0 items-center gap-1.5">
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="line-clamp-2 font-medium wrap-anywhere underline-offset-4 hover:underline" href={postHref(row.id)}>
        {row.title || "Untitled post"}
      </a>
      {#if row.featured}<PinIcon class="size-3.5 shrink-0 text-muted-foreground" aria-label="Pinned" />{/if}
    </span>
    <span class="truncate text-xs text-muted-foreground">/newsroom/{row.slug}</span>
  </div>
{/snippet}

{#snippet dateCell(value: Date)}
  <span title={formatDateTime(value)}>{formatAgo(value)}</span>
{/snippet}

<PageHeader title="Posts">
  {#snippet actions()}
    <Button onclick={newPost} disabled={creating}>
      {#if creating}<Spinner data-icon="inline-start" />{:else}<PlusIcon data-icon="inline-start" />{/if}
      New post
    </Button>
  {/snippet}
</PageHeader>

<div class="flex flex-col gap-4">
  <div class="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
    <FilterPills
      options={POST_FILTERS}
      value={args.status}
      onSelect={(status) => params.set({ status })}
      label="Filter by status" />
    <DataTableSearch
      value={args.q}
      onSearch={(q) => params.set({ q }, { replace: true })}
      placeholder="Search titles or slugs…"
      label="Search posts" />
  </div>

  <DataTable
    caption="Newsroom posts"
    {columns}
    data={data.rows}
    rowCount={data.total}
    page={args.page}
    size={args.size}
    {loading}
    getRowId={(row) => row.id}
    corner="updatedAt"
    onPageChange={(page, size, options) => params.set({ page, size }, options)}
    onRowClick={(row) => goto(postHref(row.id))}
    empty={args.q || args.status !== "all" ? "No posts match these filters." : "No posts yet."}
    onClearFilters={args.q || args.status !== "all" ? () => params.set({ q: "", status: "all" }) : undefined} />
</div>
