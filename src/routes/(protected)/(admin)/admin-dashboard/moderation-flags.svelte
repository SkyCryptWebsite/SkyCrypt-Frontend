<script lang="ts">
  import { toast } from "svelte-sonner";
  import ActionButton from "#lib/components/dashboard/ActionButton.svelte";
  import { errorMessage } from "#lib/shared/error-message";
  import { MODERATION_RULES, type ModerationRule } from "#lib/shared/moderation";

  type Props = {
    /** `null` when the request wasn't checked. */
    flags: ModerationRule[] | null;
    pending: boolean;
    subject?: "request" | "comment";
    /** Checks the request and reloads it. Left out for staff who can't review. */
    check?: () => Promise<unknown>;
  };

  let { flags, pending, subject = "request", check }: Props = $props();

  let heading = $state<HTMLElement | null>(null);
  let busy = $state(false);

  async function run() {
    busy = true;
    try {
      await check?.();
      // The button is gone now, so keyboard users would lose their place.
      heading?.focus();
    } catch (error) {
      toast.error(errorMessage(error, "The AI check didn’t work. Please try again later."));
    } finally {
      busy = false;
    }
  }
</script>

{#if flags || pending}
  <section class="flex flex-col gap-2 text-sm">
    <h3 bind:this={heading} tabindex="-1" class="font-medium outline-none">AI check</h3>
    {#if !flags}
      <p class="text-muted-foreground">This {subject} wasn’t checked.</p>
      {#if check}
        <ActionButton variant="outline" size="sm" class="w-fit" {busy} onclick={run}>Check with AI</ActionButton>
      {/if}
    {:else if flags.length}
      <ul class="list-disc ps-5">
        {#each flags as rule (rule)}
          <li>{MODERATION_RULES[rule]}</li>
        {/each}
      </ul>
      <p class="text-muted-foreground">The AI only reads the text and can be wrong, so check it yourself.</p>
    {:else}
      <p class="text-muted-foreground">Nothing flagged. The AI only reads the text and can miss things.</p>
    {/if}
  </section>
{/if}
