<script lang="ts">
  import { Button } from "$ui/button";
  import ArrowRightIcon from "@lucide/svelte/icons/arrow-right";
  import { createColumnHelper, renderComponent, renderSnippet } from "@tanstack/svelte-table";
  import Fact from "#lib/components/dashboard/Fact.svelte";
  import { formatAgo, formatDateTime, formatNumber } from "#lib/components/dashboard/format";
  import DataTable from "#lib/components/data-table/DataTable.svelte";
  import DataTableSearch from "#lib/components/data-table/DataTableSearch.svelte";
  import type { DataTableFeatures } from "#lib/components/data-table/features";
  import FilterPills from "#lib/components/data-table/FilterPills.svelte";
  import { useSearchParams } from "#lib/hooks/search-params.svelte.js";
  import { PAGE_SIZES } from "#lib/shared/admin";
  import { MODERATION_RULES } from "#lib/shared/moderation";
  import { getOverview, getStaffContext } from "../admin.remote";
  import { accessRequestHref, keyHref, userHref } from "../links";
  import ModerationFlags from "../moderation-flags.svelte";
  import { checkRequest } from "../moderation.remote";
  import PageHeader from "../page-header.svelte";
  import Person from "../person.svelte";
  import ReviewSheet from "../review-sheet.svelte";
  import StatusBadge from "../status-badge.svelte";
  import { getRateLimitRequest, listRateLimitRequests, reviewRateLimitRequest } from "./rate-limits.remote";

  const statuses = ["pending", "approved", "denied", "all"] as const;
  const reasons = [
    "Your current usage is well below your limit. Ask again when you get closer to it.",
    "Cache responses on your side first, and ask again if you still reach the limit.",
    "Tell us how many requests you need and why."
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
  const [data, staff] = $derived(await Promise.all([listRateLimitRequests(args), getStaffContext()]));
  const loading = $derived($effect.pending() > 0);

  type Row = (typeof data.rows)[number];
  const selected = $derived(
    openId ? (data.rows.find((row) => row.id === openId) ?? (await getRateLimitRequest(openId))) : null
  );
  const select = (request: string, options?: { replace: boolean }) => params.set({ request }, options);
  const refresh = () =>
    Promise.all([
      listRateLimitRequests(args).refresh(),
      getRateLimitRequest(openId).refresh(),
      getOverview().refresh()
    ]);

  const column = createColumnHelper<DataTableFeatures, Row>();
  const allColumns = column.columns([
    column.accessor("projectName", { header: "Project", cell: ({ row }) => renderSnippet(projectCell, row.original) }),
    column.accessor((row) => row.user.name, {
      id: "user",
      header: "Requested by",
      cell: ({ row }) => renderComponent(Person, { name: row.original.user.name, image: row.original.user.image })
    }),
    column.accessor("currentMax", {
      header: "Current limit",
      cell: ({ getValue }) => {
        const value = getValue();
        return value ? formatNumber(value) : "No key";
      }
    }),
    column.accessor("requestedMax", { header: "Requested", cell: ({ getValue }) => formatNumber(getValue()) }),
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
    {row.projectName}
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
  title="Rate limits"
  description="Approving raises the limit on the user’s current key right away, and on keys they generate later." />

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
      label="Search rate limit requests" />
  </div>

  <DataTable
    caption="Rate limit requests"
    {columns}
    data={data.rows}
    rowCount={data.total}
    page={args.page}
    size={args.size}
    {loading}
    numeric={["currentMax", "requestedMax"]}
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
  title={selected?.projectName ?? ""}
  approveBlock={
    selected?.accessRevoked ? "This user’s API access was revoked, so this request can only be denied." : null
  }
  rows={data.rows}
  form={(id) => reviewRateLimitRequest.for(id)}
  updates={[listRateLimitRequests(args)]}
  {reasons}
  {refresh}
  onSelect={select}>
  {#if selected}
    <div class="flex items-center justify-between gap-3 rounded-xl border p-4">
      <div>
        <p class="text-xs text-muted-foreground">Current limit</p>
        <p class="text-2xl font-semibold tabular-nums">
          {selected.currentMax ? formatNumber(selected.currentMax) : "No key"}
        </p>
      </div>
      <ArrowRightIcon class="size-5 text-muted-foreground" aria-hidden="true" />
      <div class="text-end">
        <p class="text-xs text-muted-foreground">Requested</p>
        <p class="text-2xl font-semibold tabular-nums">{formatNumber(selected.requestedMax)}</p>
      </div>
    </div>
    <section class="flex flex-col gap-2">
      <h3 class="text-sm font-medium">Why they need it</h3>
      <p class="text-sm leading-relaxed wrap-anywhere whitespace-pre-line">{selected.reason}</p>
    </section>
    {#key selected.id}
      <ModerationFlags
        flags={selected.flags}
        pending={selected.status === "pending"}
        check={
          staff.permissions.reviewRequests
            ? () => checkRequest({ type: "rate_limit_request", id: openId }).then(refresh)
            : undefined
        } />
    {/key}
    <!-- eslint-disable svelte/no-navigation-without-resolve -- Resolved in links.ts. -->
    <dl class="flex flex-col gap-2 text-sm">
      <Fact label="Requested by">
        <a class="underline underline-offset-4" href={userHref(selected.user.id)}>{selected.user.name}</a>
      </Fact>
      <Fact label="Project">
        <a class="underline underline-offset-4" href={accessRequestHref(selected.accessRequestId)}>
          {selected.projectName}
        </a>
      </Fact>
      {#if selected.keyId}
        <Fact label="API key">
          <a class="font-mono underline underline-offset-4" href={keyHref(selected.keyId)}>{selected.keyStart}…</a>
        </Fact>
        <Fact label="Requests made" class="tabular-nums">{formatNumber(selected.requestCount ?? 0)}</Fact>
        {#if selected.timeWindow}
          <Fact label="Limit applies per">{selected.timeWindow / 60_000} minutes</Fact>
        {/if}
      {/if}
    </dl>
    <!-- eslint-enable svelte/no-navigation-without-resolve -->
  {/if}
</ReviewSheet>
