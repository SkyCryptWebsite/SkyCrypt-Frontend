<script lang="ts">
  import { updateEmoji } from "$routes/(protected)/dashboard/donator-perks/perks.remote";
  import * as Popover from "$ui/popover";
  import { Spinner } from "$ui/spinner";
  import * as ToggleGroup from "$ui/toggle-group";
  import { tick } from "svelte";
  import { toast } from "svelte-sonner";
  import { errorMessage } from "#lib/shared/error-message";
  import { canSelectEmoji, coloredHearts, profileEmojiSchema } from "#lib/shared/profile-emoji";

  type Props = {
    account: {
      uuid: string;
      username: string;
      emoji: string | null;
      entitlementLevel: number;
    };
  };

  const { account }: Props = $props();

  const unlocked = $derived(account.entitlementLevel > 0);
  const anyEmoji = $derived(account.entitlementLevel >= 2);
  const savedEmoji = () => account.emoji ?? "❤️";
  let selected = $derived(savedEmoji());
  const parsed = $derived(profileEmojiSchema.safeParse(selected));
  const valid = $derived(parsed.success && canSelectEmoji(account.entitlementLevel, parsed.data));

  let saving = $state(false);
  let popoverOpen = $state(false);

  function choose(emoji: string) {
    popoverOpen = false;
    selected = emoji;
    tick().then(() => save());
  }

  function save() {
    if (!parsed.success || !valid || saving) return;
    saving = true;
    const request = updateEmoji({ uuid: account.uuid, emoji: parsed.data });
    toast.promise(request, {
      loading: "Saving your emoji…",
      success: `Emoji saved for ${account.username}.`,
      error: (error) => errorMessage(error, "Couldn’t save your emoji. Please try again.")
    });
    void request
      .catch(() => (selected = savedEmoji()))
      .finally(() => {
        saving = false;
      });
  }
</script>

<div
  class="flex min-h-28 flex-wrap items-center justify-center gap-3 rounded-2xl border bg-foreground/5 px-4 py-6 data-disabled:pointer-events-none data-disabled:opacity-30 data-disabled:select-none"
  data-disabled={!unlocked || undefined}>
  <span class="text-xl sm:text-2xl">Stats for</span>
  <Popover.Root bind:open={() => popoverOpen, (open) => (popoverOpen = open && !saving)}>
    <Popover.Trigger
      class="duration-150 interact:scale-95 disabled:interact:scale-100"
      disabled={!unlocked}
      aria-busy={saving}
      aria-label={`Change emoji of ${account.username}`}>
      <span class="inline-flex min-w-0 items-center gap-3 rounded-full bg-foreground/10 py-2 pr-4 pl-2">
        <span class="truncate text-xl font-semibold sm:text-2xl">{account.username}</span>
        {#if unlocked}
          <span class="shrink-0 text-2xl">
            {valid ? parsed.data : (account.emoji ?? "")}
          </span>
        {/if}
      </span>
    </Popover.Trigger>
    <Popover.Content collisionPadding={16} class="bg-transparent p-2 standard:glass">
      {#if anyEmoji}
        <svelte:boundary>
          {#snippet pending()}
            <Spinner class="mx-auto my-8" />
          {/snippet}
          {#snippet failed()}
            <p role="alert" class="p-2 text-sm">The emojis didn’t load. Reload the page and try again.</p>
          {/snippet}
          <!-- Its emoji list is over 400 KB. -->
          {const EmojiPicker = $derived(await import("$ui/emoji-picker"))}
          <EmojiPicker.Root
            disableInitialScroll
            bind:value={
              () => selected,
              (v) => {
                choose(v);
              }
            }
            class="contents">
            <EmojiPicker.Viewport class="border-0">
              <div class="flex items-center justify-between gap-2">
                <EmojiPicker.Search autofocus placeholder="Search emojis…" aria-label="Search emojis" />
                <EmojiPicker.SkinToneSelector previewEmoji="🫶" class="mt-1 h-9 text-xl" />
              </div>

              <EmojiPicker.List class="h-auto" />
              <EmojiPicker.Footer class="flex max-w-full place-items-center gap-2 px-2">
                {#snippet children({ active })}
                  <div class="flex w-[calc(100%-40px)] items-center gap-2">
                    <span class="text-lg">{active?.emoji}</span>
                    <span class="truncate text-xs text-muted-foreground">
                      {active?.data.name}
                    </span>
                  </div>
                {/snippet}
              </EmojiPicker.Footer>
            </EmojiPicker.Viewport>
          </EmojiPicker.Root>
        </svelte:boundary>
      {:else}
        <ToggleGroup.Root
          type="single"
          aria-label="Heart color"
          class="grid grid-cols-4 gap-1"
          bind:value={() => selected, (value) => value && choose(value)}>
          {#each coloredHearts as heart (heart)}
            <ToggleGroup.Item value={heart} class="size-11 text-2xl">{heart}</ToggleGroup.Item>
          {/each}
        </ToggleGroup.Root>
      {/if}
    </Popover.Content>
  </Popover.Root>
</div>
