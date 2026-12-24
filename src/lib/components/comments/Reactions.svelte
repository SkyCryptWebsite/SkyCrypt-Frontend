<script lang="ts">
  import { Button } from "$ui/button";
  import * as HoverCard from "$ui/hover-card";
  import * as Popover from "$ui/popover";
  import SmilePlusIcon from "@lucide/svelte/icons/smile-plus";
  import { toast } from "svelte-sonner";
  import { formatNumber } from "#lib/components/dashboard/format";
  import { REACTIONS, type Reaction, type ReactionSummary } from "#lib/shared/comments";
  import { errorMessage } from "#lib/shared/error-message";
  import { cn } from "#lib/shared/utils";
  import { askToSignIn } from "./sign-in";
  import { floating, quietButton } from "./styles";

  type Props = {
    reactions: ReactionSummary[];
    options: readonly Reaction[];
    signedIn: boolean;
    size?: "sm" | "default";
    /** What is reacted to, for screen readers, e.g. "this post". */
    subject: string;
    onReact: (reaction: Reaction, on: boolean) => Promise<unknown>;
  };

  let { reactions, options, signedIn, size = "default", subject, onReact }: Props = $props();

  let picking = $state(false);
  let busy = $state(false);

  const isMine = (reaction: Reaction) => reactions.some((entry) => entry.reaction === reaction && entry.mine);
  const names = new Intl.ListFormat("en", { type: "conjunction" });

  function who({ names: shown, count }: ReactionSummary) {
    const others = count - shown.length;
    return names.format(
      others > 0 ? [...shown, `${formatNumber(others)} ${others === 1 ? "other" : "others"}`] : shown
    );
  }

  async function toggle(reaction: Reaction) {
    picking = false;
    if (!signedIn) {
      askToSignIn();
      return;
    }
    if (busy) return;
    busy = true;
    try {
      await onReact(reaction, !isMine(reaction));
    } catch (error) {
      toast.error(errorMessage(error, "Your reaction wasn’t saved. Please try again."));
    } finally {
      busy = false;
    }
  }
</script>

<div
  class={["flex flex-wrap items-center", size === "sm" ? "gap-1.5" : "gap-2"]}
  role="group"
  aria-label="Reactions to {subject}">
  {#each reactions as entry (entry.reaction)}
    {const { emoji, label } = $derived(REACTIONS[entry.reaction])}
    <HoverCard.Root openDelay={300}>
      <HoverCard.Trigger>
        {#snippet child({ props })}
          <button
            type="button"
            {...props}
            class={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 text-sm font-medium tabular-nums transition-[background-color,border-color,scale] outline-none hover:bg-foreground/10 focus-visible:ring-3 focus-visible:ring-ring/50 interact:scale-95",
              size === "sm" ? "hit-area-y-1.5 h-8" : "hit-area-1 h-9",
              entry.mine ? "border-foreground/40 bg-foreground/15" : "bg-foreground/5"
            )}
            aria-pressed={entry.mine}
            aria-label="{label}, {formatNumber(entry.count)}"
            onclick={() => toggle(entry.reaction)}>
            <span class="text-base leading-none" aria-hidden="true">{emoji}</span>
            {formatNumber(entry.count)}
          </button>
        {/snippet}
      </HoverCard.Trigger>
      <HoverCard.Content
        side="top"
        align="start"
        collisionPadding={8}
        class={[floating, "flex w-auto max-w-72 items-center gap-3"]}>
        <span class="text-3xl leading-none" aria-hidden="true">{emoji}</span>
        <span class="wrap-anywhere">{who(entry)}</span>
      </HoverCard.Content>
    </HoverCard.Root>
  {/each}

  <Popover.Root bind:open={picking}>
    <Popover.Trigger>
      {#snippet child({ props })}
        <Button
          {...props}
          variant="ghost"
          size={size === "sm" ? "icon-sm" : "icon"}
          class={[quietButton, "border-border", size === "sm" ? "hit-area-y-1.5" : "hit-area-1"]}
          aria-label="React to {subject}">
          <SmilePlusIcon />
        </Button>
      {/snippet}
    </Popover.Trigger>
    <Popover.Content side="top" align="start" collisionPadding={8} class={[floating, "w-auto flex-row gap-1 p-1.5"]}>
      {#each options as reaction (reaction)}
        <Button
          variant="ghost"
          class={[quietButton, "size-11 rounded-lg text-xl aria-pressed:bg-foreground/15 interact:scale-95"]}
          aria-label={REACTIONS[reaction].label}
          aria-pressed={isMine(reaction)}
          title={REACTIONS[reaction].label}
          onclick={() => toggle(reaction)}>
          <span aria-hidden="true">{REACTIONS[reaction].emoji}</span>
        </Button>
      {/each}
    </Popover.Content>
  </Popover.Root>
</div>
