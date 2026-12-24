<script lang="ts" module>
  const tones = {
    waiting: "bg-status-waiting/15 text-status-waiting",
    good: "bg-status-good/15 text-status-good",
    bad: "bg-status-bad/15 text-status-bad",
    idle: "bg-foreground/10 text-muted-foreground",
    planned: "bg-status-planned/15 text-status-planned"
  } as const;

  const styles = {
    pending: { label: "Pending", tone: "waiting" },
    approved: { label: "Approved", tone: "good" },
    denied: { label: "Denied", tone: "bad" },
    revoked: { label: "Revoked", tone: "bad" },
    enabled: { label: "Enabled", tone: "good" },
    disabled: { label: "Disabled", tone: "bad" },
    banned: { label: "Banned", tone: "bad" },
    live: { label: "Live", tone: "good" },
    published: { label: "Published", tone: "good" },
    scheduled: { label: "Scheduled", tone: "planned" },
    draft: { label: "Draft", tone: "idle" },
    changes: { label: "Edited", tone: "waiting" },
    off: { label: "Off", tone: "idle" },
    ended: { label: "Ended", tone: "idle" }
  } as const satisfies Record<string, { label: string; tone: keyof typeof tones }>;

  export type Status = keyof typeof styles;
</script>

<script lang="ts">
  import { Badge } from "$ui/badge";
  import { cn } from "$utils";

  type Props = {
    status: Status;
    /** Replaces the default wording, e.g. with a date. */
    label?: string;
    title?: string;
  };

  let { status, label, title }: Props = $props();
</script>

<Badge class={cn("h-auto min-h-5 max-w-full whitespace-normal", tones[styles[status].tone])} {title}>
  {label ?? styles[status].label}
</Badge>
