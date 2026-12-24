<script lang="ts">
  import { beforeNavigate } from "$app/navigation";
  import { BANNER_VARIANTS } from "$types";
  import * as AlertDialog from "$ui/alert-dialog";
  import { Badge } from "$ui/badge";
  import { Button } from "$ui/button";
  import * as Field from "$ui/field";
  import * as Select from "$ui/select";
  import * as Sheet from "$ui/sheet";
  import { Switch } from "$ui/switch";
  import PencilIcon from "@lucide/svelte/icons/pencil";
  import PlusIcon from "@lucide/svelte/icons/plus";
  import Trash2Icon from "@lucide/svelte/icons/trash-2";
  import type { JSONContent } from "@tiptap/core";
  import { toast } from "svelte-sonner";
  import ActionButton from "#lib/components/dashboard/ActionButton.svelte";
  import { restoreFocus } from "#lib/components/dashboard/focus";
  import { formatLocalDateTime } from "#lib/components/dashboard/format";
  import Banner, { BANNER_LABELS } from "#lib/components/newsroom/Banner.svelte";
  import { errorMessage } from "#lib/shared/error-message";
  import { bannerData, excerpt, type BannerData } from "#lib/shared/newsroom";
  import DateTimePicker from "../date-time-picker.svelte";
  import PageHeader from "../page-header.svelte";
  import Person, { profilePerson } from "../person.svelte";
  import StatusBadge, { type Status } from "../status-badge.svelte";
  import BannerEditor from "./banner-editor.svelte";
  import { deleteBanner, listBanners, saveBanner } from "./banners.remote";

  const banners = $derived(await listBanners());
  type Row = (typeof banners)[number];

  const emptyDoc: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };
  const blank = (): BannerData => ({
    content: emptyDoc,
    variant: "info",
    dismissible: true,
    enabled: true,
    startsAt: null,
    endsAt: null
  });

  let editing = $state<{ id: string; version: Date | null; data: BannerData } | null>(null);
  let deleting = $state<Row | null>(null);
  let saving = $state(false);
  let saved = "";
  let problem = $state<{ message: string; field?: PropertyKey } | null>(null);
  let discardOpen = $state(false);

  function status(row: Pick<BannerData, "enabled" | "startsAt" | "endsAt">): Status {
    const now = new Date();
    if (!row.enabled) return "off";
    if (row.endsAt && row.endsAt <= now) return "ended";
    return row.startsAt && row.startsAt > now ? "scheduled" : "live";
  }

  function edit(row: Row | null, data: BannerData) {
    editing = { id: row?.id ?? crypto.randomUUID(), version: row?.updatedAt ?? null, data };
    saved = JSON.stringify(data);
    problem = null;
  }

  const submitLabel = $derived.by(() => {
    if (!editing || editing.version) return "Save banner";
    const next = status(editing.data);
    if (next === "live") return "Publish banner";
    return next === "scheduled" ? "Schedule banner" : "Save banner";
  });

  const unsaved = () => !!editing && JSON.stringify(editing.data) !== saved;

  // Back is how people close a full-screen panel on a phone.
  beforeNavigate(({ cancel, willUnload }) => {
    if (!saving && !unsaved()) return;
    cancel();
    if (!willUnload && !saving) discardOpen = true;
  });

  function close() {
    if (saving) return;
    if (!unsaved()) editing = null;
    else discardOpen = true;
  }

  const FAILED = "Unable to save the banner. Please try again.";

  async function save() {
    if (!editing) return;
    const data = $state.snapshot(editing.data) as BannerData;
    const issue = bannerData.safeParse(data).error?.issues[0];
    problem = issue ? { message: issue.message, field: issue.path[0] } : null;
    if (problem) {
      document.getElementById(problem.field === "endsAt" ? "banner-ends" : "banner-content")?.focus();
      return;
    }
    saving = true;
    try {
      await saveBanner({ id: editing.id, version: editing.version, data });
      toast.success(status(data) === "live" ? "Banner is live." : "Banner saved.");
      editing = null;
    } catch (error) {
      problem = { message: errorMessage(error, FAILED) };
    } finally {
      saving = false;
    }
  }

  async function remove(row: Row) {
    deleting = null;
    try {
      await deleteBanner({ id: row.id, version: row.updatedAt }).updates(
        listBanners().withOverride((current) => current.filter((banner) => banner.id !== row.id))
      );
      toast.success("Banner deleted.");
    } catch (error) {
      toast.error(errorMessage(error, "Unable to delete the banner. Please try again."));
    } finally {
      restoreFocus();
    }
  }
</script>

<PageHeader title="Banners" description="Notices at the top of every page. Changes reach open pages right away.">
  {#snippet actions()}
    <Button onclick={() => edit(null, blank())}><PlusIcon data-icon="inline-start" />New banner</Button>
  {/snippet}
</PageHeader>

{#if banners.length}
  <ul class="flex flex-col gap-3">
    {#each banners as row (row.id)}
      <li class="flex flex-col gap-3 rounded-xl border bg-background/50 p-4 sm:flex-row sm:items-center">
        <div class="flex min-w-0 flex-1 flex-col gap-2">
          <Banner html={row.html} variant={row.variant} class="overflow-hidden rounded-lg border" />
          <div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <StatusBadge status={status(row)} />
            <Badge variant="outline">{BANNER_LABELS[row.variant]}</Badge>
            {#if !row.dismissible}<Badge variant="outline">Not dismissible</Badge>{/if}
            {#if row.startsAt}<span>From {formatLocalDateTime(row.startsAt)}</span>{/if}
            {#if row.endsAt}<span>Until {formatLocalDateTime(row.endsAt)}</span>{/if}
            <Person {...profilePerson(row.author)} />
          </div>
        </div>
        <div class="flex gap-2">
          <Button
            variant="outline"
            aria-label="Edit banner: {excerpt(row.content, 40)}"
            onclick={() =>
              edit(row, {
                content: row.content,
                variant: row.variant,
                dismissible: row.dismissible,
                enabled: row.enabled,
                startsAt: row.startsAt,
                endsAt: row.endsAt
              })
            }>
            <PencilIcon data-icon="inline-start" />Edit
          </Button>
          <Button
            variant="destructive"
            aria-label="Delete banner: {excerpt(row.content, 40)}"
            onclick={() => (deleting = row)}>
            <Trash2Icon data-icon="inline-start" />Delete
          </Button>
        </div>
      </li>
    {/each}
  </ul>
{:else}
  <p class="rounded-xl border bg-background/50 p-10 text-center text-sm text-muted-foreground">
    No banners yet. Create one to tell visitors about an outage or a release.
  </p>
{/if}

<Sheet.Root
  bind:open={
    () => !!editing,
    (open) => {
      if (!open) close();
    }
  }>
  <Sheet.Content
    class="gap-0 overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-lg"
    onCloseAutoFocus={restoreFocus}>
    {#if editing}
      <Sheet.Header class="border-b p-4 pe-14 sm:px-6 sm:pe-14">
        <Sheet.Title>{editing.version ? "Edit banner" : "New banner"}</Sheet.Title>
        <Sheet.Description>Keep it to a line or two. Link to a post for the details.</Sheet.Description>
      </Sheet.Header>
      <div class="flex flex-col gap-6 p-4 sm:p-6">
        <Field.FieldGroup>
          <Field.Field>
            <Field.FieldLabel for="banner-content">Message</Field.FieldLabel>
            <BannerEditor
              id="banner-content"
              content={editing.data.content}
              onchange={(content) => editing && (editing.data.content = content)} />
            {#if problem?.field === "content"}<Field.FieldError errors={[problem]} />{/if}
          </Field.Field>
          <Field.Field>
            <Field.FieldLabel for="banner-variant">Style</Field.FieldLabel>
            <Select.Root type="single" bind:value={editing.data.variant}>
              <Select.Trigger id="banner-variant" class="w-full">{BANNER_LABELS[editing.data.variant]}</Select.Trigger>
              <Select.Content>
                {#each BANNER_VARIANTS as variant (variant)}
                  <Select.Item value={variant}>{BANNER_LABELS[variant]}</Select.Item>
                {/each}
              </Select.Content>
            </Select.Root>
          </Field.Field>
          <Field.Field>
            <Field.FieldLabel for="banner-starts">Starts</Field.FieldLabel>
            <DateTimePicker id="banner-starts" bind:value={editing.data.startsAt} placeholder="Right away" />
          </Field.Field>
          <Field.Field>
            <Field.FieldLabel for="banner-ends">Ends</Field.FieldLabel>
            <DateTimePicker
              id="banner-ends"
              bind:value={editing.data.endsAt}
              placeholder="When disabled"
              future
              aria-describedby={problem?.field === "endsAt" ? "banner-ends-error" : undefined} />
            {#if problem?.field === "endsAt"}<Field.FieldError id="banner-ends-error" errors={[problem]} />{/if}
          </Field.Field>
          <Field.Field orientation="horizontal">
            <Switch id="banner-dismissible" bind:checked={editing.data.dismissible} />
            <Field.FieldLabel for="banner-dismissible">Visitors can dismiss it</Field.FieldLabel>
          </Field.Field>
          <Field.Field orientation="horizontal">
            <Switch id="banner-enabled" bind:checked={editing.data.enabled} />
            <Field.FieldLabel for="banner-enabled">Enabled</Field.FieldLabel>
          </Field.Field>
        </Field.FieldGroup>
        {#if problem && !problem.field}<Field.FieldError errors={[problem]} />{/if}
        <div class="flex justify-end gap-2">
          <ActionButton variant="outline" blocked={saving} onclick={close}>Cancel</ActionButton>
          <ActionButton onclick={save} busy={saving}>{submitLabel}</ActionButton>
        </div>
      </div>
    {/if}
  </Sheet.Content>
</Sheet.Root>

<AlertDialog.Root
  open={!!deleting}
  onOpenChange={(open) => {
    if (!open) deleting = null;
  }}>
  <AlertDialog.Content onCloseAutoFocus={restoreFocus}>
    <AlertDialog.Header>
      <AlertDialog.Title>Delete this banner?</AlertDialog.Title>
      <AlertDialog.Description>It disappears from every open page right away.</AlertDialog.Description>
    </AlertDialog.Header>
    <AlertDialog.Footer>
      <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
      <AlertDialog.Action variant="destructive" onclick={() => deleting && remove(deleting)}>Delete</AlertDialog.Action>
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>

<AlertDialog.Root bind:open={discardOpen}>
  <AlertDialog.Content>
    <AlertDialog.Header>
      <AlertDialog.Title>Discard your changes?</AlertDialog.Title>
      <AlertDialog.Description>This banner has changes you haven’t saved.</AlertDialog.Description>
    </AlertDialog.Header>
    <AlertDialog.Footer>
      <AlertDialog.Cancel>Keep editing</AlertDialog.Cancel>
      <AlertDialog.Action
        variant="destructive"
        onclick={() => {
          discardOpen = false;
          editing = null;
        }}>
        Discard
      </AlertDialog.Action>
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>
