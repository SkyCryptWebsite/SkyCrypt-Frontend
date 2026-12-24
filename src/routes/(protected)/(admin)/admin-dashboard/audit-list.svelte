<script lang="ts">
  import { formatAgo, formatDateTime } from "#lib/components/dashboard/format";
  import type { AuditEntry } from "#lib/server/admin";
  import { AUDIT_ACTIONS, auditDetail } from "#lib/shared/admin";
  import { auditActor, auditSubjectHref, auditTarget } from "./links";

  type Props = {
    entries: AuditEntry[];
    /** Hide the target where every entry is about the page it's on. */
    showTarget?: boolean;
    empty?: string;
  };

  let { entries, showTarget = false, empty = "No staff actions yet." }: Props = $props();
  const link = "rounded-sm underline-offset-4 hover:underline";
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- Links come resolved from links.ts. -->
{#if entries.length}
  <ul class="flex flex-col divide-y">
    {#each entries as entry (entry.id)}
      {const target = $derived(showTarget ? auditTarget(entry) : null)}
      {const subject = $derived(auditSubjectHref(entry))}
      {const detail = $derived(auditDetail(entry.action, entry.details, entry.createdAt))}
      <li class="flex items-baseline justify-between gap-4 py-2.5 text-sm first:pt-0 last:pb-0">
        <div class="flex min-w-0 flex-col gap-0.5">
          <p class="wrap-anywhere">
            {#if subject}
              <a class="font-medium {link}" href={subject}>{AUDIT_ACTIONS[entry.action]}</a>
            {:else}
              <span class="font-medium">{AUDIT_ACTIONS[entry.action]}</span>
            {/if}
            {#if target?.href}
              <span class="text-muted-foreground">·</span>
              <a class={link} href={target.href}>{target.label}</a>
            {:else if target}
              <span class="text-muted-foreground">· {target.label}</span>
            {/if}
            {#if detail}<span class="text-muted-foreground">· {detail}</span>{/if}
          </p>
          <p class="text-xs wrap-anywhere text-muted-foreground">
            by {auditActor(entry)}{#if entry.note}{": "}{entry.note}{/if}
          </p>
        </div>
        <time
          class="shrink-0 text-xs text-muted-foreground tabular-nums"
          datetime={new Date(entry.createdAt).toISOString()}
          title={formatDateTime(entry.createdAt)}>
          {formatAgo(entry.createdAt)}
        </time>
      </li>
    {/each}
  </ul>
{:else}
  <p class="text-sm text-muted-foreground">{empty}</p>
{/if}
