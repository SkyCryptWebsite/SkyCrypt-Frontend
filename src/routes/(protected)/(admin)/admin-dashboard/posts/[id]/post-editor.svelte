<script lang="ts">
  import { beforeNavigate, goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { POST_TYPES } from "$types";
  import * as AlertDialog from "$ui/alert-dialog";
  import { Button, buttonVariants } from "$ui/button";
  import * as Collapsible from "$ui/collapsible";
  import * as Field from "$ui/field";
  import { Input } from "$ui/input";
  import * as Select from "$ui/select";
  import * as Sheet from "$ui/sheet";
  import { Spinner } from "$ui/spinner";
  import { Switch } from "$ui/switch";
  import { Textarea } from "$ui/textarea";
  import { bustCache, cn } from "$utils";
  import ChevronDownIcon from "@lucide/svelte/icons/chevron-down";
  import EllipsisIcon from "@lucide/svelte/icons/ellipsis";
  import ExternalLinkIcon from "@lucide/svelte/icons/external-link";
  import HistoryIcon from "@lucide/svelte/icons/history";
  import ImagePlusIcon from "@lucide/svelte/icons/image-plus";
  import RefreshCwIcon from "@lucide/svelte/icons/refresh-cw";
  import Trash2Icon from "@lucide/svelte/icons/trash-2";
  import { isHttpError } from "@sveltejs/kit";
  import type { Snippet } from "svelte";
  import { toast } from "svelte-sonner";
  import ActionButton from "#lib/components/dashboard/ActionButton.svelte";
  import { restoreFocus } from "#lib/components/dashboard/focus";
  import { formatLocalDateTime } from "#lib/components/dashboard/format";
  import Panel from "#lib/components/dashboard/Panel.svelte";
  import { stripTransientNodes } from "#lib/components/edra/extensions";
  import { createEditor, Edra } from "#lib/components/edra/shadcn";
  import { POST_TYPE_LABELS } from "#lib/components/newsroom/TypeBadge.svelte";
  import { errorMessage } from "#lib/shared/error-message";
  import { postData, slugify, type PostData } from "#lib/shared/newsroom";
  import DateTimePicker from "../../date-time-picker.svelte";
  import PageHeader from "../../page-header.svelte";
  import Person, { profilePerson } from "../../person.svelte";
  import StatusBadge from "../../status-badge.svelte";
  import PostStatus from "../post-status.svelte";
  import {
    deletePost,
    discardChanges,
    getPost,
    getRevision,
    keepDraft,
    listPosts,
    listRevisions,
    publishPost,
    savePost,
    unpublishPost
  } from "../posts.remote";
  import { uploadFile, uploadImage } from "../upload";

  let { id }: { id: string } = $props();
  const listHref = resolve("/(protected)/(admin)/admin-dashboard/posts");

  // Loaded once; afterwards this component owns the fields and autosaves them.
  // svelte-ignore state_referenced_locally
  const initial = await getPost(id);
  // Not awaited: a failed refresh would replace the editor, and what was typed, with an error.
  const post = $derived(getPost(id).current ?? initial);

  const { content: initialContent, ...initialFields } = initial.data;
  const fields = $state(initialFields);
  // Raw, because the document is replaced on every keystroke and never mutated in place.
  let content = $state.raw(initialContent);
  // A new post takes its slug from the title until someone edits the slug or publishes.
  let slugFollowsTitle = initial.status === "draft" && initialFields.slug.startsWith("untitled-");
  let tagsInput = $state(initialFields.tags.join(", "));

  const data = (): PostData => ({ ...$state.snapshot(fields), content });
  // Built the same way as `currentJson`, so the key order matches.
  let savedJson = $state(JSON.stringify(data()));
  let failedJson = $state<string | null>(null);
  let saving = $state(false);
  let saveError = $state<string | null>(null);
  /** The field to blame for `saveError`, when it's one the editor can see. */
  let invalidField = $state<PropertyKey | null>(null);
  /** The version these fields are based on. */
  let version = initial.updatedAt;
  /** Status and date of that version; `post` already shows a colleague's during a conflict. */
  let based: Pick<typeof initial, "status" | "publishedAt"> = initial;
  let conflict = $state(false);
  let busy = $state(false);
  let publishAt = $state<Date | null>(initial.publishedAt);
  let titleMissing = $state(false);
  let confirming = $state<"unpublish" | "discard" | "delete" | "leave" | "theirs" | null>(null);
  let historyOpen = $state(false);
  let allTools = $state(false);

  const currentJson = $derived(JSON.stringify(data()));
  const dirty = $derived(currentJson !== savedJson);
  const isPublished = $derived(post.status === "published");
  const isScheduled = $derived(isPublished && !!post.publishedAt && post.publishedAt > new Date());

  const newDate = $derived(
    publishAt && (isScheduled || publishAt.getTime() !== post.publishedAt?.getTime()) ? publishAt : null
  );
  /** Live already, with nothing new to publish. */
  const upToDate = $derived(isPublished && !isScheduled && !dirty && !post.hasChanges && !newDate);
  const scheduleLabel = $derived(isScheduled ? "Update scheduled post" : "Schedule");
  const publishLabel = $derived(isPublished && !isScheduled ? "Publish changes" : "Publish now");

  const editor = createEditor({
    content: initialContent,
    label: "Post content",
    onFileUpload: async (file) => {
      try {
        return await uploadFile(file);
      } catch (error) {
        toast.error(errorMessage(error, "Upload failed. Please try again."));
        throw error;
      }
    },
    onUpdate: ({ editor }) => (content = stripTransientNodes(editor.getJSON()))
  });

  const message = (error: unknown) => errorMessage(error, "Something went wrong. Please try again.");
  /** Commands report failed validation only as "Bad Request", so the reason has to come from checking here. */
  function invalidReason() {
    const issue = postData.safeParse(data()).error?.issues[0];
    invalidField = issue?.path[0] ?? null;
    return issue?.message ?? null;
  }

  /** Shows why the server refused a version and remembers it, so it isn't sent again until it changes. */
  function refuse(error: unknown, json: string) {
    saveError = message(error);
    failedJson = json;
    if (isHttpError(error, 409)) invalidField = "slug";
    if (isHttpError(error, 412)) conflict = true;
  }

  type Attempt = {
    data: PostData;
    /** For actions that change whether the post is live. */
    status?: typeof initial.status;
  };
  /** What the server may hold: the last version it confirmed, and everything sent since without an answer. */
  let sent: Attempt[] = [{ data: initial.data }];
  /** Ignores key order, which the database doesn't keep. */
  const canonical = (value: unknown) =>
    JSON.stringify(value, (_, nested) =>
      nested && typeof nested === "object" && !Array.isArray(nested)
        ? Object.fromEntries(Object.entries(nested).sort(([a], [b]) => (a < b ? -1 : 1)))
        : nested
    );

  /** A save's response can get lost. A colleague may have published the same text, so the status counts too. */
  async function recoverVersion() {
    await getPost(id).refresh();
    const { current } = getPost(id);
    if (!current) return false;
    const sameStatus =
      current.status === based.status && current.publishedAt?.getTime() === based.publishedAt?.getTime();
    const ours = sent.some(
      (attempt) =>
        (attempt.status ? attempt.status === current.status : sameStatus) &&
        canonical(attempt.data) === canonical(current.data)
    );
    if (ours) {
      version = current.updatedAt;
      based = current;
    }
    return ours;
  }

  /** Runs an action based on `version`; `next` is what the post becomes. */
  async function send<T>(next: Attempt | null, action: () => Promise<T>) {
    const parsed = next && { ...next, data: postData.parse(next.data) };
    const attempt = async () => {
      const result = await action();
      if (parsed) sent = [{ data: parsed.data }];
      return result;
    };
    try {
      return await attempt();
    } catch (error) {
      if (isHttpError(error, 412) && (await recoverVersion())) return attempt();
      if (parsed && !(isHttpError(error) && error.status < 500)) sent = [...sent, parsed];
      throw error;
    }
  }

  let inFlight: Promise<unknown> | null = null;

  /** Runs one change at a time, because each needs the version the one before it ended with. */
  async function queued<T>(task: () => Promise<T>) {
    while (inFlight) await inFlight;
    const running = task();
    inFlight = running.catch(() => {}).finally(() => (inFlight = null));
    return running;
  }

  const save = () => queued(saveNow);

  async function saveNow() {
    if (conflict) return;
    const json = currentJson;
    if (json === savedJson) {
      saveError = failedJson = invalidField = null;
      return;
    }
    const invalid = invalidReason();
    if (invalid) {
      saveError = invalid;
      failedJson = json;
      return;
    }
    saving = true;
    try {
      const next: PostData = JSON.parse(json);
      version = await send({ data: next }, () => savePost({ id, version, data: next }).updates(listPosts));
      savedJson = json;
      saveError = failedJson = null;
    } catch (error) {
      refuse(error, json);
    } finally {
      saving = false;
    }
  }

  // Autosave shortly after typing stops. A failed version isn't retried until it changes.
  $effect(() => {
    if (!dirty && saveError && !conflict) saveError = failedJson = invalidField = null;
    if (!dirty || saving || busy || conflict || currentJson === failedJson) return;
    const timeout = setTimeout(save, 1500);
    return () => clearTimeout(timeout);
  });

  // Set once leaving is safe or the editor chose to lose the changes.
  let leaving = false;
  let leave = () => {};
  beforeNavigate(async (navigation) => {
    const { cancel, type, to, willUnload } = navigation;
    if (leaving || (!dirty && !inFlight)) return;
    if (type === "leave") cancel();
    // The browser asks by itself before unloading.
    if (willUnload || !to) return;
    cancel();
    leave = () => {
      leaving = true;
      if (navigation.type === "popstate") history.go(navigation.delta);
      else void goto(to.url);
    };
    await save();
    if (dirty) confirming = "leave";
    else leave();
  });

  /** Follows what a publishing action changed; its response already updated the query. */
  function syncStatus() {
    based = post;
    publishAt = post.publishedAt;
    // Unpublishing falls back to the live slug when another post took the new one.
    if (!dirty && post.data.slug !== fields.slug) {
      fields.slug = post.data.slug;
      savedJson = JSON.stringify(data());
    }
  }

  const focusInvalid = () => invalidField && document.getElementById(`post-${String(invalidField)}`)?.focus();

  /** Saves pending edits first, so nothing is lost. */
  async function unpublish(success: string) {
    busy = true;
    try {
      await save();
      if (saveError) {
        toast.error(saveError);
        return;
      }
      await queued(async () => {
        version = await send({ data: JSON.parse(savedJson), status: "draft" }, () =>
          unpublishPost({ id, version }).updates(listPosts)
        );
        syncStatus();
      });
      toast.success(success);
    } catch (error) {
      refuse(error, currentJson);
      toast.error(message(error));
    } finally {
      busy = false;
      restoreFocus();
    }
  }

  /** Publishing sends the current fields along, so they count as saved afterwards. */
  async function publish(date: Date | null) {
    if (!fields.title.trim()) {
      titleMissing = true;
      document.getElementById("post-title")?.focus();
      return;
    }
    const invalid = invalidReason();
    if (invalid) {
      toast.error(invalid);
      focusInvalid();
      return;
    }
    busy = true;
    try {
      const goesLive = await queued(async () => {
        const json = currentJson;
        const next: PostData = JSON.parse(json);
        const live = await send({ data: next, status: "published" }, () =>
          publishPost({ id, version, data: next, publishedAt: date }).updates(listPosts)
        );
        version = live.updatedAt;
        savedJson = json;
        syncStatus();
        return live.publishedAt;
      });
      saveError = failedJson = null;
      toast.success(goesLive > new Date() ? `Scheduled for ${formatLocalDateTime(goesLive)}.` : "Published.");
    } catch (error) {
      refuse(error, currentJson);
      toast.error(message(error));
      focusInvalid();
    } finally {
      busy = false;
      restoreFocus();
    }
  }

  async function discard() {
    busy = true;
    try {
      await queued(() => send(null, () => discardChanges({ id, version })));
      // Reload to show the published version; nothing local is worth keeping.
      savedJson = currentJson;
      location.reload();
    } catch (error) {
      refuse(error, currentJson);
      toast.error(message(error));
      busy = false;
    }
  }

  async function remove() {
    busy = true;
    try {
      await queued(() => send(null, () => deletePost({ id, version }).updates(listPosts)));
      savedJson = currentJson;
      toast.success("Post deleted.");
      await goto(listHref);
    } catch (error) {
      refuse(error, currentJson);
      toast.error(message(error));
      busy = false;
    }
  }

  /** Leaves a conflict by loading the colleague's version. */
  async function loadTheirs(keepMine: boolean) {
    try {
      if (keepMine) await keepDraft({ id, data: data() });
      savedJson = currentJson;
      location.reload();
    } catch (error) {
      toast.error(invalidReason() ?? message(error));
    }
  }

  function load(next: PostData) {
    const { content: nextContent, ...nextFields } = next;
    Object.assign(fields, nextFields);
    tagsInput = nextFields.tags.join(", ");
    editor?.commands.setContent(nextContent);
    content = nextContent;
  }

  function openHistory() {
    historyOpen = true;
    // The list can still be there from before the last publish.
    void listRevisions(id).refresh();
  }

  async function restore(revisionId: string) {
    const unpublished = dirty || post.hasChanges || !isPublished;
    busy = true;
    try {
      const revision = await getRevision(revisionId);
      if (unpublished) await keepDraft({ id, data: data() });
      load(revision);
      historyOpen = false;
      toast.success(
        unpublished
          ? "Version restored. What you had before is in the history."
          : "Version restored. Publish to make it live."
      );
    } catch (error) {
      toast.error(message(error));
    } finally {
      busy = false;
    }
  }

  async function preview() {
    await save();
    // Not the typed slug: when that was refused, it belongs to another post.
    window.open(`/newsroom/${post.data.slug}?preview=1`, "_blank", "noopener");
  }

  const confirmations = $derived({
    unpublish: isScheduled
      ? {
          title: "Cancel this schedule?",
          description: "The post goes back to being a draft and won’t go live.",
          cancel: "Keep schedule",
          submit: "Cancel schedule",
          action: () => unpublish("Schedule cancelled.")
        }
      : {
          title: "Unpublish this post?",
          description: "Visitors can’t open it anymore, and links to it stop working until you publish it again.",
          cancel: "Cancel",
          submit: "Unpublish",
          action: () => unpublish("Post unpublished.")
        },
    discard: {
      title: "Discard unpublished changes?",
      description: "The editor goes back to the published version. This can’t be undone.",
      cancel: "Cancel",
      submit: "Discard changes",
      action: discard
    },
    delete: {
      title: "Delete this post?",
      description: "It disappears from the newsroom right away, along with its history. This can’t be undone.",
      cancel: "Cancel",
      submit: "Delete",
      action: remove
    },
    theirs: {
      title: "Discard your changes?",
      description: "The editor loads your colleague’s version. What you changed since your last save is lost.",
      cancel: "Cancel",
      submit: "Discard mine",
      action: () => loadTheirs(false)
    },
    leave: {
      title: "Leave without saving?",
      description: `Your last changes couldn’t be saved: ${saveError ?? "you kept typing while they were being saved."}`,
      cancel: "Keep editing",
      submit: "Leave without saving",
      action: () => leave()
    }
  });

  let heroUploading = $state(false);
  async function onHeroFile(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    heroUploading = true;
    try {
      fields.heroImage = { ...(await uploadImage(file)), alt: fields.heroImage?.alt ?? "" };
    } catch (error) {
      toast.error(message(error));
    } finally {
      heroUploading = false;
    }
  }

  const syncTags = () =>
    (fields.tags = [
      ...new Set(
        tagsInput
          .split(",")
          .map((tag) => tag.trim().toLowerCase())
          .filter(Boolean)
      )
    ]);

  const statusText = $derived.by(() => {
    if (saving) return "Saving…";
    if (saveError) return saveError;
    if (dirty) return "Unsaved changes";
    if (post.hasChanges) return "Changes saved, not published yet";
    return "Saved";
  });
</script>

<svelte:window
  ononline={() => saveError && void save()}
  onbeforeunload={(event) => {
    if (dirty) event.preventDefault();
  }} />

<PageHeader title="Edit post">
  {#snippet badges()}
    <PostStatus status={post.status} publishedAt={post.publishedAt} hasChanges={post.hasChanges} />
  {/snippet}
  {#snippet description()}
    <span class={saveError ? "text-destructive" : undefined} role="status">{statusText}</span>
    {#if conflict}
      <Button variant="link" class="h-auto p-0" onclick={() => loadTheirs(true)}>
        Load theirs and keep mine in the history
      </Button>
      <span aria-hidden="true">·</span>
      <Button variant="link" class="h-auto p-0" onclick={() => (confirming = "theirs")}>Discard mine</Button>
    {:else if saveError && !invalidField}
      <Button
        variant="link"
        class="h-auto p-0"
        onclick={async () => {
          await save();
          restoreFocus();
        }}>
        Try again
      </Button>
    {/if}
  {/snippet}
  {#snippet actions()}
    <Button variant="outline" onclick={openHistory}><HistoryIcon data-icon="inline-start" />History</Button>
    <Button variant="outline" onclick={preview}><ExternalLinkIcon data-icon="inline-start" />Preview</Button>
  {/snippet}
</PageHeader>

<div class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
  <div class="flex min-w-0 flex-col gap-4">
    <Field.Field data-invalid={titleMissing}>
      <Field.FieldLabel for="post-title" class="sr-only">Title</Field.FieldLabel>
      <Input
        id="post-title"
        bind:value={fields.title}
        maxlength={200}
        placeholder="Post title"
        class="h-12 text-2xl font-semibold md:text-2xl"
        aria-invalid={titleMissing}
        aria-describedby={titleMissing ? "post-title-error" : undefined}
        oninput={() => {
          titleMissing = false;
          if (slugFollowsTitle) fields.slug = slugify(fields.title) || initialFields.slug;
        }} />
      {#if titleMissing}
        <Field.FieldError id="post-title-error" errors={[{ message: "Give the post a title before publishing." }]} />
      {/if}
    </Field.Field>
    <div class="flex min-w-0 flex-col overflow-hidden rounded-xl border bg-background/50">
      {#if editor}
        <Edra.Root {editor}>
          <div class="flex items-start border-b p-1">
            <Edra.Toolbar
              class="h-auto min-w-0 flex-1 flex-wrap gap-1 {allTools ? '' : 'max-md:h-9 max-md:overflow-hidden'}" />
            <Button
              variant="ghost"
              size="icon"
              class="md:hidden"
              aria-label="More formatting"
              aria-expanded={allTools}
              onclick={() => (allTools = !allTools)}>
              <EllipsisIcon />
            </Button>
          </div>
          <Edra.BubbleMenu />
          <Edra.DragHandle />
          <Edra.Content class="min-h-[45svh] px-4 py-6 sm:px-12 lg:min-h-[calc(100svh-19rem)]" />
        </Edra.Root>
      {/if}
    </div>
  </div>

  <aside
    class="flex flex-col gap-4 lg:sticky lg:top-16 lg:-m-1 lg:max-h-[calc(100svh-5rem)] lg:overflow-y-auto lg:mask-b-from-95% lg:p-1 lg:pb-8"
    aria-label="Post settings">
    <Panel title="Publishing">
      {#if !isPublished}<p class="-mt-3 text-sm text-muted-foreground">Only staff can see drafts.</p>{/if}
      <Field.Field>
        <Field.FieldLabel for="post-publish-at">Publish date</Field.FieldLabel>
        <DateTimePicker id="post-publish-at" bind:value={publishAt} placeholder="When you publish" />
        <Field.FieldDescription>A future date schedules the post. Past dates backdate it.</Field.FieldDescription>
      </Field.Field>
      <div class="flex flex-col gap-2">
        {#if newDate}
          <ActionButton class="max-lg:hidden" onclick={() => publish(newDate)} blocked={busy || conflict}>
            {newDate > new Date() ? scheduleLabel : "Publish with this date"}
          </ActionButton>
        {/if}
        <ActionButton
          class={newDate ? undefined : "max-lg:hidden"}
          variant={newDate ? "outline" : "default"}
          onclick={() => publish(null)}
          {busy}
          blocked={conflict || upToDate}>
          {publishLabel}
        </ActionButton>
        {#if post.hasChanges}
          <ActionButton variant="outline" onclick={() => (confirming = "discard")} blocked={busy || conflict}>
            Discard unpublished changes
          </ActionButton>
        {/if}
      </div>
      <div class="flex flex-wrap gap-2 border-t pt-4">
        {#if isPublished}
          <ActionButton
            class="flex-1"
            variant="outline"
            onclick={() => (confirming = "unpublish")}
            blocked={busy || conflict}>
            {isScheduled ? "Cancel schedule" : "Unpublish"}
          </ActionButton>
        {/if}
        <ActionButton
          class="flex-1"
          variant="destructive"
          icon={Trash2Icon}
          onclick={() => (confirming = "delete")}
          blocked={busy || conflict}>
          Delete
        </ActionButton>
      </div>
    </Panel>

    <Panel title="Details">
      <Field.FieldGroup>
        <Field.Field>
          <Field.FieldTitle>Author</Field.FieldTitle>
          <Person {...profilePerson(post.author)} class="text-sm" />
        </Field.Field>
        <Field.Field data-invalid={invalidField === "slug"}>
          <Field.FieldLabel for="post-slug">Slug</Field.FieldLabel>
          <Input
            id="post-slug"
            bind:value={fields.slug}
            maxlength={200}
            aria-invalid={invalidField === "slug"}
            aria-describedby={invalidField === "slug" ? "post-slug-error" : undefined}
            oninput={() => (slugFollowsTitle = false)}
            onblur={() => (fields.slug = slugify(fields.slug) || initialFields.slug)} />
          <Field.FieldDescription class="wrap-anywhere">/newsroom/{fields.slug}</Field.FieldDescription>
          {#if invalidField === "slug"}
            <Field.FieldError id="post-slug-error" errors={[{ message: saveError ?? "" }]} />
          {/if}
        </Field.Field>
        <Field.Field>
          <Field.FieldLabel for="post-type">Category</Field.FieldLabel>
          <Select.Root type="single" bind:value={fields.type}>
            <Select.Trigger id="post-type" class="w-full">{POST_TYPE_LABELS[fields.type]}</Select.Trigger>
            <Select.Content>
              {#each POST_TYPES as type (type)}
                <Select.Item value={type}>{POST_TYPE_LABELS[type]}</Select.Item>
              {/each}
            </Select.Content>
          </Select.Root>
        </Field.Field>
        <Field.Field>
          <Field.FieldLabel for="post-excerpt">Excerpt</Field.FieldLabel>
          <Textarea id="post-excerpt" bind:value={fields.excerpt} maxlength={280} rows={3} />
          <Field.FieldDescription>{fields.excerpt.length}/280, shown on cards.</Field.FieldDescription>
        </Field.Field>
        <Field.Field data-invalid={invalidField === "tags"}>
          <Field.FieldLabel for="post-tags">Tags</Field.FieldLabel>
          <Input
            id="post-tags"
            bind:value={tagsInput}
            oninput={syncTags}
            aria-invalid={invalidField === "tags"}
            aria-describedby={invalidField === "tags" ? "post-tags-error" : undefined}
            placeholder="dungeons, update" />
          <Field.FieldDescription>Comma separated, up to 10.</Field.FieldDescription>
          {#if invalidField === "tags"}
            <Field.FieldError id="post-tags-error" errors={[{ message: saveError ?? "" }]} />
          {/if}
        </Field.Field>
        <Field.Field orientation="horizontal">
          <Switch id="post-featured" bind:checked={fields.featured} />
          <Field.FieldLabel for="post-featured">Pin to the top of the newsroom</Field.FieldLabel>
        </Field.Field>
      </Field.FieldGroup>
    </Panel>

    {@render optional("Hero image", fields.heroImage ? "Added" : "None", hero)}
    {@render optional("SEO", fields.seoTitle || fields.seoDescription ? "Customized" : "From title and excerpt", seo)}
  </aside>
  <div class="sticky bottom-0 z-10 -mx-4 -mb-4 border-t bg-background p-3 md:-mx-6 md:-mb-6 lg:hidden">
    <ActionButton class="w-full" onclick={() => publish(newDate)} {busy} blocked={conflict || upToDate}>
      {#if newDate}
        {newDate > new Date() ? scheduleLabel : "Publish with this date"}
      {:else}
        {publishLabel}
      {/if}
    </ActionButton>
  </div>
</div>

{#snippet optional(title: string, summary: string, content: Snippet)}
  <Collapsible.Root class="shrink-0 rounded-xl border bg-background/50">
    <Collapsible.Trigger
      class="group flex w-full items-center gap-2 rounded-xl p-4 text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-5">
      <span class="font-semibold">{title}</span>
      <span class="min-w-0 flex-1 truncate text-end text-sm text-muted-foreground">{summary}</span>
      <ChevronDownIcon class="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180" />
    </Collapsible.Trigger>
    <Collapsible.Content class="px-4 pb-4 sm:px-5 sm:pb-5">{@render content()}</Collapsible.Content>
  </Collapsible.Root>
{/snippet}

{#snippet hero()}
  <div class="flex flex-col gap-3">
    {#if fields.heroImage}
      <img
        src={fields.heroImage.url}
        alt={fields.heroImage.alt}
        width={fields.heroImage.width}
        height={fields.heroImage.height}
        class="aspect-video w-full rounded-lg border object-cover" />
      <Field.Field>
        <Field.FieldLabel for="post-hero-alt">Alt text</Field.FieldLabel>
        <Input id="post-hero-alt" bind:value={fields.heroImage.alt} maxlength={300} />
      </Field.Field>
    {/if}
    <div class="flex gap-2">
      <!-- A label, because an input inside a button can't be reached properly by keyboard. -->
      <label
        class={cn(
          buttonVariants({ variant: "outline" }),
          "relative flex-1 has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:opacity-50"
        )}>
        {#if heroUploading}
          <Spinner data-icon="inline-start" />
        {:else}
          <ImagePlusIcon data-icon="inline-start" />
        {/if}
        {fields.heroImage ? "Replace" : "Upload"}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
          aria-label="{fields.heroImage ? 'Replace' : 'Upload'} hero image"
          class="absolute inset-0 cursor-pointer opacity-0"
          disabled={heroUploading}
          onchange={onHeroFile} />
      </label>
      {#if fields.heroImage}
        <Button
          variant="ghost"
          size="icon"
          aria-label="Refresh hero image cache"
          title="Refresh cache"
          onclick={() => {
            if (fields.heroImage) fields.heroImage.url = bustCache(fields.heroImage.url);
          }}>
          <RefreshCwIcon />
        </Button>
        <Button
          variant="ghost"
          onclick={() => {
            fields.heroImage = null;
            restoreFocus();
          }}>
          Remove
        </Button>
      {/if}
    </div>
  </div>
{/snippet}

{#snippet seo()}
  <Field.FieldGroup>
    <Field.Field>
      <Field.FieldLabel for="post-seo-title">Title</Field.FieldLabel>
      <Input id="post-seo-title" bind:value={fields.seoTitle} maxlength={70} placeholder={fields.title} />
    </Field.Field>
    <Field.Field>
      <Field.FieldLabel for="post-seo-description">Description</Field.FieldLabel>
      <Textarea
        id="post-seo-description"
        bind:value={fields.seoDescription}
        maxlength={160}
        rows={3}
        placeholder={fields.excerpt} />
    </Field.Field>
  </Field.FieldGroup>
{/snippet}

<Sheet.Root bind:open={historyOpen}>
  <Sheet.Content class="gap-0 overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
    <Sheet.Header class="border-b p-4 pe-14 sm:px-6 sm:pe-14">
      <Sheet.Title>History</Sheet.Title>
      <Sheet.Description>Every publish is kept, and so is the draft you replace by restoring one.</Sheet.Description>
    </Sheet.Header>
    <svelte:boundary>
      {#snippet pending()}
        <div class="flex justify-center p-6"><Spinner /></div>
      {/snippet}
      {#snippet failed(_, reset)}
        <div class="flex flex-col items-start gap-2 p-4 text-sm text-muted-foreground sm:px-6" role="alert">
          The history couldn’t be loaded.
          <Button
            variant="outline"
            size="sm"
            onclick={() => {
              void listRevisions(id).refresh();
              reset();
            }}>
            Try again
          </Button>
        </div>
      {/snippet}
      {const revisions = $derived(await listRevisions(id))}
      <ol class="flex flex-col divide-y sm:px-2">
        {#each revisions as revision (revision.id)}
          <li class="flex items-center justify-between gap-3 p-4">
            <div class="flex min-w-0 flex-col gap-1 text-sm">
              <span class="flex min-w-0 items-center gap-2">
                <span class="truncate font-medium">{revision.title || "Untitled post"}</span>
                <StatusBadge status={revision.kind} />
              </span>
              <span class="text-muted-foreground">{formatLocalDateTime(revision.createdAt)}</span>
              <Person {...profilePerson(revision.publishedBy)} class="text-muted-foreground" />
            </div>
            <ActionButton
              variant="outline"
              size="sm"
              aria-label="Restore {revision.kind === 'draft' ? 'draft of ' : ''}{revision.title ||
              'Untitled post'} from {formatLocalDateTime(revision.createdAt)}"
              onclick={() => restore(revision.id)}
              blocked={busy || conflict}>
              Restore
            </ActionButton>
          </li>
        {:else}
          <li class="p-4 text-sm text-muted-foreground">No earlier versions.</li>
        {/each}
      </ol>
    </svelte:boundary>
  </Sheet.Content>
</Sheet.Root>

<AlertDialog.Root
  bind:open={
    () => !!confirming,
    (open) => {
      if (!open) confirming = null;
    }
  }>
  <AlertDialog.Content onCloseAutoFocus={restoreFocus}>
    {#if confirming}
      {const { title, description, cancel, submit, action } = $derived(confirmations[confirming])}
      <AlertDialog.Header>
        <AlertDialog.Title>{title}</AlertDialog.Title>
        <AlertDialog.Description>{description}</AlertDialog.Description>
      </AlertDialog.Header>
      <AlertDialog.Footer>
        <AlertDialog.Cancel>{cancel}</AlertDialog.Cancel>
        <AlertDialog.Action
          variant={confirming === "unpublish" ? "default" : "destructive"}
          onclick={() => {
            const confirmed = action;
            confirming = null;
            void confirmed();
          }}>
          {submit}
        </AlertDialog.Action>
      </AlertDialog.Footer>
    {/if}
  </AlertDialog.Content>
</AlertDialog.Root>
