<script lang="ts">
  import { resolve } from "$app/paths";
  import { Button } from "$ui/button";
  import { createColumnHelper, renderComponent, renderSnippet } from "@tanstack/svelte-table";
  import RemoveCommentDialog from "#lib/components/comments/RemoveCommentDialog.svelte";
  import Fact from "#lib/components/dashboard/Fact.svelte";
  import { formatAgo, formatDateTime } from "#lib/components/dashboard/format";
  import DataTable from "#lib/components/data-table/DataTable.svelte";
  import DataTableSearch from "#lib/components/data-table/DataTableSearch.svelte";
  import type { DataTableFeatures } from "#lib/components/data-table/features";
  import FilterPills from "#lib/components/data-table/FilterPills.svelte";
  import { useSearchParams } from "#lib/hooks/search-params.svelte.js";
  import { PAGE_SIZES } from "#lib/shared/admin";
  import { removeComment } from "#lib/shared/comments.remote";
  import { COMMENT_REMOVAL_REASONS, MODERATION_RULES } from "#lib/shared/moderation";
  import { getOverview, getStaffContext } from "../admin.remote";
  import { userHref } from "../links";
  import ModerationFlags from "../moderation-flags.svelte";
  import { checkRequest } from "../moderation.remote";
  import PageHeader from "../page-header.svelte";
  import Person from "../person.svelte";
  import ReviewSheet from "../review-sheet.svelte";
  import StatusBadge from "../status-badge.svelte";
  import { getComment, listComments, reviewComment } from "./comments.remote";

  const statuses = ["pending", "approved", "denied", "all"] as const;

  const params = useSearchParams(
    { page: 1, size: 25, q: "", status: "pending" as (typeof statuses)[number], request: "" },
    { size: PAGE_SIZES, status: statuses }
  );
  const openId = $derived(params.current.request);
  const args = $derived.by(() => {
    const { request: _, ...rest } = params.current;
    return rest;
  });
  const [data, staff] = $derived(await Promise.all([listComments(args), getStaffContext()]));
  const loading = $derived($effect.pending() > 0);

  type Row = (typeof data.rows)[number];
  const selected = $derived(openId ? (data.rows.find((row) => row.id === openId) ?? (await getComment(openId))) : null);
  const select = (request: string, options?: { replace: boolean }) => params.set({ request }, options);
  const refresh = () =>
    Promise.all([listComments(args).refresh(), getComment(openId).refresh(), getOverview().refresh()]);
  let removing = $state(false);

  const column = createColumnHelper<DataTableFeatures, Row>();
  const allColumns = column.columns([
    column.accessor("text", { header: "Comment", cell: ({ row }) => renderSnippet(textCell, row.original) }),
    column.accessor((row) => row.user.name, {
      id: "user",
      header: "Written by",
      cell: ({ row }) => renderComponent(Person, { name: row.original.user.name, image: row.original.user.image })
    }),
    column.accessor((row) => row.post.title, { id: "post", header: "Post" }),
    column.accessor("status", {
      id: "status",
      header: "Status",
      cell: ({ getValue }) => renderComponent(StatusBadge, { status: getValue() })
    }),
    column.accessor("createdAt", { header: "Written", cell: ({ getValue }) => renderSnippet(dateCell, getValue()) })
  ]);
  // Every row has the same status unless all of them are shown.
  const columns = $derived(args.status === "all" ? allColumns : allColumns.filter(({ id }) => id !== "status"));
</script>

{#snippet textCell(row: Row)}
  <Button
    id="request-{row.id}"
    variant="link"
    class="h-auto justify-start p-0 text-start font-medium wrap-anywhere whitespace-normal text-foreground"
    onclick={() => select(row.id)}>
    <span class="line-clamp-2">{row.text}</span>
  </Button>
  {#if staff.permissions.moderateComments && row.status === "pending" && row.reviewBlock}
    <span class="block text-xs text-muted-foreground">Needs another reviewer</span>
  {/if}
  {#if row.status === "pending" && row.flags?.length}
    <span class="block text-xs whitespace-normal text-muted-foreground">
      Flagged: {row.flags.map((rule) => MODERATION_RULES[rule]).join(", ")}
    </span>
  {/if}
{/snippet}

{#snippet dateCell(value: Date)}
  <span title={formatDateTime(value)}>{formatAgo(value)}</span>
{/snippet}

<PageHeader
  title="Comments"
  description="Comments appear right away unless the AI check flags them or doesn’t work. Those wait here." />

<div class="flex flex-col gap-4">
  <div class="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
    <FilterPills
      options={statuses}
      value={args.status}
      onSelect={(status) => params.set({ status })}
      label="Filter by status" />
    <DataTableSearch
      value={args.q}
      onSearch={(q) => params.set({ q }, { replace: true })}
      placeholder="Search comments, users or posts…"
      label="Search comments" />
  </div>

  <DataTable
    caption="Comments"
    {columns}
    data={data.rows}
    rowCount={data.total}
    page={args.page}
    size={args.size}
    {loading}
    getRowId={(row) => row.id}
    corner="createdAt"
    onPageChange={(page, size, options) => params.set({ page, size }, options)}
    onRowClick={(row) => select(row.id)}
    empty={
      args.status === "pending" && !args.q
        ? "All caught up. No comments are waiting for review."
        : "No comments match these filters."
    }
    onClearFilters={args.q || args.status !== "pending" ? () => params.set({ q: "", status: "pending" }) : undefined} />
</div>

<ReviewSheet
  id={openId}
  request={selected}
  title={selected ? `Comment by ${selected.user.name}` : ""}
  missing={{ title: "Comment not found", description: "Its author may have deleted it." }}
  noteHelp="The author sees this. Required when you deny."
  rows={data.rows}
  form={(id) => reviewComment.for(id)}
  updates={[listComments(args)]}
  reasons={COMMENT_REMOVAL_REASONS}
  {refresh}
  onSelect={select}>
  {#if selected}
    <p class="text-sm leading-relaxed wrap-anywhere whitespace-pre-line">{selected.text}</p>
    {#key selected.id}
      <ModerationFlags
        subject="comment"
        flags={selected.flags}
        pending={selected.status === "pending"}
        check={
          staff.permissions.moderateComments
            ? () => checkRequest({ type: "comment", id: openId }).then(refresh)
            : undefined
        } />
    {/key}
    <!-- eslint-disable svelte/no-navigation-without-resolve -- Resolved in links.ts and here. -->
    <dl class="flex flex-col gap-2 text-sm">
      <Fact label="Written by">
        <a class="underline underline-offset-4" href={userHref(selected.user.id)}>{selected.user.name}</a>
      </Fact>
      <Fact label={selected.isReply ? "Reply on" : "Post"}>
        <a
          class="underline underline-offset-4"
          href="{resolve('/newsroom/[slug]', { slug: selected.post.slug })}#comments">
          {selected.post.title}
        </a>
      </Fact>
      {#if selected.editedAt}<Fact label="Edited">{formatDateTime(selected.editedAt)}</Fact>{/if}
    </dl>
    <!-- eslint-enable svelte/no-navigation-without-resolve -->
    {#if selected.status === "approved" && !selected.reviewBlock}
      <Button variant="destructive" class="w-fit cursor-pointer" onclick={() => (removing = true)}>
        Remove comment
      </Button>
      <RemoveCommentDialog
        bind:open={removing}
        onRemove={(note) => removeComment({ id: openId, note }).then(refresh)} />
    {/if}
  {/if}
</ReviewSheet>
