<script lang="ts">
  import { resolve } from "$app/paths";
  import { Button } from "$ui/button";
  import * as Table from "$ui/table";
  import Fact from "#lib/components/dashboard/Fact.svelte";
  import { formatAgo, formatDateTime, formatNumber } from "#lib/components/dashboard/format";
  import { getOverview } from "./admin.remote";
  import { listApiRequests } from "./api-requests/api-requests.remote";
  import AuditList from "./audit-list.svelte";
  import { listComments } from "./comments/comments.remote";
  import { accessRequestHref, commentHref, rateLimitRequestHref } from "./links";
  import PageHeader from "./page-header.svelte";
  import Person from "./person.svelte";
  import { listRateLimitRequests } from "./rate-limits/rate-limits.remote";

  const SHOWN = 10;
  const [overview, access, limits, comments] = $derived(
    await Promise.all([
      getOverview(),
      listApiRequests({ status: "pending", size: SHOWN }),
      listRateLimitRequests({ status: "pending", size: SHOWN }),
      listComments({ status: "pending", size: SHOWN })
    ])
  );

  const waiting = $derived(
    [
      ...access.rows.map((row) => ({ ...row, project: row.name, href: accessRequestHref(row.id), asks: "An API key" })),
      ...limits.rows.map((row) => ({
        ...row,
        project: row.projectName,
        href: rateLimitRequestHref(row.id),
        asks: `${formatNumber(row.requestedMax)} requests${row.currentMax ? `, up from ${formatNumber(row.currentMax)}` : ""}`
      })),
      ...comments.rows.map((row) => ({
        ...row,
        project: row.text,
        href: commentHref(row.id),
        asks: `A comment on ${row.post.title}`
      }))
    ]
      .sort((a, b) => Number(!!a.reviewBlock) - Number(!!b.reviewBlock) || +a.createdAt - +b.createdAt)
      .slice(0, SHOWN)
  );
  const reviewable = $derived(
    overview.apiRequests.reviewable + overview.rateLimits.reviewable + overview.comments.reviewable
  );
  const total = $derived(overview.apiRequests.total + overview.rateLimits.total + overview.comments.total);

  const keysHref = resolve("admin-dashboard/api-keys");
  const usersHref = resolve("admin-dashboard/users");
  const facts = $derived([
    { label: "Active keys", value: overview.keys.active, href: `${keysHref}?state=enabled` },
    { label: "Disabled keys", value: overview.keys.total - overview.keys.active, href: `${keysHref}?state=disabled` },
    { label: "Users", value: overview.users.total, href: usersHref },
    { label: "Staff", value: overview.users.staff, href: `${usersHref}?filter=staff` },
    { label: "Banned", value: overview.users.banned, href: `${usersHref}?filter=banned` }
  ]);
  const title = $derived.by(() => {
    if (reviewable) return `${formatNumber(reviewable)} waiting for review`;
    return total ? "Nothing for you to review" : "Nothing waiting";
  });
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- Resolved above and in links.ts. -->
<PageHeader {title}>
  {#snippet description()}
    <dl class="flex flex-wrap gap-x-5 gap-y-1">
      {#each facts as fact (fact.label)}
        <Fact label={fact.label}>
          <a
            class="rounded-sm text-foreground tabular-nums underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
            href={fact.href}>
            {formatNumber(fact.value)}
          </a>
        </Fact>
      {/each}
    </dl>
  {/snippet}
</PageHeader>

{#if waiting.length}
  <section class="flex flex-col gap-3" aria-label="Waiting for review">
    <div class="overflow-hidden rounded-xl border bg-background/50">
      <Table.Root>
        <Table.Caption class="sr-only">Waiting for review</Table.Caption>
        <Table.Header class="bg-foreground/5 max-md:sr-only">
          <Table.Row>
            <Table.Head class="px-4">Project or comment</Table.Head>
            <Table.Head class="px-4">Asks for</Table.Head>
            <Table.Head class="px-4">From</Table.Head>
            <Table.Head class="px-4 text-end">Submitted</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {#each waiting as row (row.id)}
            <Table.Row class="max-md:grid max-md:grid-cols-[1fr_auto] max-md:gap-x-4 max-md:gap-y-1 max-md:p-4">
              <Table.Cell class="whitespace-normal max-md:p-0 md:px-4 md:py-3">
                <a class="font-semibold wrap-anywhere underline-offset-4 hover:underline" href={row.href}>
                  <span class="line-clamp-2">{row.project}</span>
                </a>
                {#if row.reviewBlock}
                  <span class="block text-xs text-muted-foreground">Needs another reviewer</span>
                {/if}
              </Table.Cell>
              <Table.Cell class="whitespace-normal max-md:order-1 max-md:p-0 md:px-4 md:py-3">{row.asks}</Table.Cell>
              <Table.Cell class="max-md:order-1 max-md:col-span-full max-md:p-0 md:px-4 md:py-3">
                <Person name={row.user.name} image={row.user.image} />
              </Table.Cell>
              <Table.Cell class="text-end text-muted-foreground max-md:p-0 md:px-4 md:py-3">
                <time datetime={new Date(row.createdAt).toISOString()} title={formatDateTime(row.createdAt)}>
                  {formatAgo(row.createdAt)}
                </time>
              </Table.Cell>
            </Table.Row>
          {/each}
        </Table.Body>
      </Table.Root>
    </div>
    {#if total > waiting.length}
      <div class="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" href={resolve("admin-dashboard/api-requests")}>
          All {formatNumber(overview.apiRequests.total)} access requests
        </Button>
        <Button variant="outline" size="sm" href={resolve("admin-dashboard/rate-limits")}>
          All {formatNumber(overview.rateLimits.total)} rate limit requests
        </Button>
        <Button variant="outline" size="sm" href={resolve("admin-dashboard/comments")}>
          All {formatNumber(overview.comments.total)} comments
        </Button>
      </div>
    {/if}
  </section>
{/if}
<!-- eslint-enable svelte/no-navigation-without-resolve -->

{#if overview.recent}
  <section class="flex flex-col gap-4" aria-labelledby="staff-activity">
    <div class="flex items-center justify-between gap-3">
      <h2 id="staff-activity" class="text-xl font-semibold">What staff did</h2>
      <Button variant="outline" size="sm" href={resolve("admin-dashboard/audit-log")}>Open audit log</Button>
    </div>
    <AuditList entries={overview.recent} showTarget />
  </section>
{/if}
