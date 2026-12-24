<script lang="ts">
  import { Button } from "$ui/button";
  import ExternalLinkIcon from "@lucide/svelte/icons/external-link";
  import { createColumnHelper, renderComponent, renderSnippet } from "@tanstack/svelte-table";
  import Fact from "#lib/components/dashboard/Fact.svelte";
  import { formatAgo, formatDate, formatDateTime } from "#lib/components/dashboard/format";
  import DataTable from "#lib/components/data-table/DataTable.svelte";
  import DataTableSearch from "#lib/components/data-table/DataTableSearch.svelte";
  import type { DataTableFeatures } from "#lib/components/data-table/features";
  import FilterPills from "#lib/components/data-table/FilterPills.svelte";
  import { useSearchParams } from "#lib/hooks/search-params.svelte.js";
  import { PAGE_SIZES } from "#lib/shared/admin";
  import { API_USE_CASES } from "#lib/shared/constants/developer";
  import { MODERATION_RULES } from "#lib/shared/moderation";
  import { getOverview, getStaffContext } from "../admin.remote";
  import { keyHref, userHref } from "../links";
  import ModerationFlags from "../moderation-flags.svelte";
  import { checkRequest } from "../moderation.remote";
  import PageHeader from "../page-header.svelte";
  import Person from "../person.svelte";
  import ReviewSheet from "../review-sheet.svelte";
  import StatusBadge from "../status-badge.svelte";
  import { getApiRequest, listApiRequests, reviewApiRequest } from "./api-requests.remote";

  const statuses = ["pending", "approved", "denied", "revoked", "all"] as const;
  const reasons = [
    "The link doesn’t show your project. Add a page or repository we can look at.",
    "Tell us more about what you’re building and how it uses SkyCrypt data.",
    "A mod can’t contain the API key, because players could copy it. Set up your own server that keeps the key and calls our API, then tell us about it.",
    "This use isn’t allowed by our API policy."
  ];

  const params = useSearchParams(
    { page: 1, size: 25, q: "", status: "pending" as (typeof statuses)[number], request: "" },
    { size: PAGE_SIZES, status: statuses }
  );
  const openId = $derived(params.current.request);
  const args = $derived.by(() => {
    const { request: _, ...rest } = params.current;
    return rest;
  });
  const [data, staff] = $derived(await Promise.all([listApiRequests(args), getStaffContext()]));
  const loading = $derived($effect.pending() > 0);

  type Row = (typeof data.rows)[number];
  const selected = $derived(
    openId ? (data.rows.find((row) => row.id === openId) ?? (await getApiRequest(openId))) : null
  );
  const useCaseLabel = (value: string) => API_USE_CASES.find((useCase) => useCase.value === value)?.label ?? value;
  const select = (request: string, options?: { replace: boolean }) => params.set({ request }, options);
  const refresh = () =>
    Promise.all([listApiRequests(args).refresh(), getApiRequest(openId).refresh(), getOverview().refresh()]);

  const column = createColumnHelper<DataTableFeatures, Row>();
  const allColumns = column.columns([
    column.accessor("name", { header: "Project", cell: ({ row }) => renderSnippet(projectCell, row.original) }),
    column.accessor((row) => row.user.name, {
      id: "user",
      header: "Requested by",
      cell: ({ row }) => renderComponent(Person, { name: row.original.user.name, image: row.original.user.image })
    }),
    column.accessor("useCase", { header: "Use case", cell: ({ getValue }) => useCaseLabel(getValue()) }),
    column.accessor("status", {
      id: "status",
      header: "Status",
      cell: ({ getValue }) => renderComponent(StatusBadge, { status: getValue() })
    }),
    column.accessor("createdAt", { header: "Submitted", cell: ({ getValue }) => renderSnippet(dateCell, getValue()) })
  ]);
  // Every row has the same status unless all of them are shown.
  const columns = $derived(args.status === "all" ? allColumns : allColumns.filter(({ id }) => id !== "status"));
</script>

{#snippet projectCell(row: Row)}
  <Button
    id="request-{row.id}"
    variant="link"
    class="h-auto justify-start p-0 text-start font-medium whitespace-normal text-foreground"
    onclick={() => select(row.id)}>
    {row.name}
  </Button>
  {#if staff.permissions.reviewRequests && row.status === "pending" && row.reviewBlock}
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
  title="Access requests"
  description={
    staff.permissions.reviewRequests
      ? "Decide who gets an API key. The longest waiting request comes first."
      : "Who asked for an API key. Moderators and higher review them."
  } />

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
      placeholder="Search projects or users…"
      label="Search access requests" />
  </div>

  <DataTable
    caption="API access requests"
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
        ? "All caught up. No requests are waiting for review."
        : "No requests match these filters."
    }
    onClearFilters={args.q || args.status !== "pending" ? () => params.set({ q: "", status: "pending" }) : undefined} />
</div>

<ReviewSheet
  id={openId}
  request={selected}
  title={selected?.name ?? ""}
  rows={data.rows}
  form={(id) => reviewApiRequest.for(id)}
  updates={[listApiRequests(args)]}
  {reasons}
  {refresh}
  onSelect={select}>
  {#if selected}
    <section class="flex flex-col gap-2">
      <h3 class="text-sm font-medium">What they’re building</h3>
      <p class="text-sm leading-relaxed wrap-anywhere whitespace-pre-line">{selected.description}</p>
    </section>
    {#if selected.proof}
      <section class="flex flex-col gap-2">
        <h3 class="text-sm font-medium">What they can show</h3>
        <p class="text-sm leading-relaxed wrap-anywhere whitespace-pre-line">{selected.proof}</p>
      </section>
    {/if}
    {#if selected.useCase === "mod"}
      <section class="flex flex-col gap-2">
        <h3 class="text-sm font-medium">Where the key is kept</h3>
        <p class="text-sm leading-relaxed wrap-anywhere whitespace-pre-line">
          {selected.keyLocation ?? "Not asked when this request was sent."}
        </p>
      </section>
    {/if}
    {#key selected.id}
      <ModerationFlags
        flags={selected.flags}
        pending={selected.status === "pending"}
        check={
          staff.permissions.reviewRequests
            ? () => checkRequest({ type: "api_key_request", id: openId }).then(refresh)
            : undefined
        } />
    {/key}
    <!-- eslint-disable svelte/no-navigation-without-resolve -- Resolved in links.ts, or a user's external link. -->
    <dl class="flex flex-col gap-2 text-sm">
      <Fact label="Link">
        <!-- User-submitted URL: shown in full and opened without referrer or opener. -->
        <a
          class="wrap-anywhere underline underline-offset-4"
          href={selected.url}
          target="_blank"
          rel="noopener noreferrer nofollow">
          {selected.url}<ExternalLinkIcon class="ms-1 inline size-3.5" aria-hidden="true" />
        </a>
      </Fact>
      <Fact label="Use case">{useCaseLabel(selected.useCase)}</Fact>
      <Fact label="Requested by">
        <a class="underline underline-offset-4" href={userHref(selected.user.id)}>{selected.user.name}</a>
      </Fact>
      <Fact label="Joined">{formatDate(selected.user.createdAt)}</Fact>
      <Fact label="Earlier requests" class="tabular-nums">{selected.previousRequests || "None"}</Fact>
      {#if selected.status === "approved" || selected.status === "revoked"}
        <Fact label="API key">
          {#if selected.keyId}
            <a class="font-mono underline underline-offset-4" href={keyHref(selected.keyId)}>{selected.keyStart}…</a>
            <StatusBadge status={selected.keyEnabled ? "enabled" : "disabled"} />
          {:else}
            None right now
          {/if}
        </Fact>
      {/if}
    </dl>
    <!-- eslint-enable svelte/no-navigation-without-resolve -->
  {/if}
</ReviewSheet>
