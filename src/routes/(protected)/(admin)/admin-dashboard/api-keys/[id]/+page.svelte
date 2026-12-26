<script lang="ts">
  import { goto, refreshAll } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import { Badge } from "$ui/badge";
  import { Button } from "$ui/button";
  import { Checkbox } from "$ui/checkbox";
  import * as Dialog from "$ui/dialog";
  import * as Field from "$ui/field";
  import { Input } from "$ui/input";
  import { Textarea } from "$ui/textarea";
  import ExternalLinkIcon from "@lucide/svelte/icons/external-link";
  import GaugeIcon from "@lucide/svelte/icons/gauge";
  import PencilIcon from "@lucide/svelte/icons/pencil";
  import PowerIcon from "@lucide/svelte/icons/power";
  import PowerOffIcon from "@lucide/svelte/icons/power-off";
  import Trash2Icon from "@lucide/svelte/icons/trash-2";
  import { toast } from "svelte-sonner";
  import ActionButton from "#lib/components/dashboard/ActionButton.svelte";
  import Fact from "#lib/components/dashboard/Fact.svelte";
  import { focusInvalid } from "#lib/components/dashboard/focus";
  import { formatDate, formatDateTime, formatNumber } from "#lib/components/dashboard/format";
  import Panel from "#lib/components/dashboard/Panel.svelte";
  import { API_KEY_SCOPES, API_USE_CASES, type ApiKeyScope } from "#lib/shared/constants/developer";
  import { errorMessage } from "#lib/shared/error-message";
  import AuditList from "../../audit-list.svelte";
  import { accessRequestHref, userHref } from "../../links";
  import PageHeader from "../../page-header.svelte";
  import Person from "../../person.svelte";
  import StatusBadge from "../../status-badge.svelte";
  import { getApiKeyDetail, updateApiKey } from "../api-keys.remote";
  import KeyActionDialog, { type KeyAction } from "../key-action-dialog.svelte";

  const listHref = resolve("/(protected)/(admin)/admin-dashboard/api-keys");
  const id = $derived(page.params.id ?? "");
  const detail = $derived(await getApiKeyDetail(id));
  const key = $derived(detail.key);
  let cancelled = $state(0);
  // A new instance after Cancel, since a form keeps its errors.
  const editForm = $derived(updateApiKey.for(`${id}:${cancelled}`));

  let editOpen = $state(false);
  let action = $state.raw<KeyAction | null>(null);
  const open = (kind: KeyAction["kind"]) => (action = { kind, key, ownerName: detail.owner.name });

  const scopes = Object.keys(API_KEY_SCOPES) as ApiKeyScope[];
  async function backToList() {
    await goto(listHref);
    // The list may still be cached from before, with the deleted key in it.
    void refreshAll();
  }

  const useCaseLabel = (value: string) => API_USE_CASES.find((useCase) => useCase.value === value)?.label ?? value;

  /** The form as it was opened, to keep edits when the dialog is closed by accident. */
  let opened = "";
  const formState = () => JSON.stringify(editForm.fields.value());

  function openEdit() {
    if (opened && formState() !== opened) {
      editOpen = true;
      return;
    }
    editForm.fields.set({
      id,
      name: key.name ?? "",
      scopes: key.scopes,
      metadata: Object.keys(key.metadata).length ? JSON.stringify(key.metadata, null, 2) : "",
      note: "",
      revision: key.revision
    });
    opened = formState();
    editOpen = true;
  }
</script>

<PageHeader title={key.name ?? "Unnamed key"}>
  {#snippet badges()}<StatusBadge status={key.enabled ? "enabled" : "disabled"} />{/snippet}
  {#snippet description()}
    <code class="font-mono">{key.start}…</code> ·
    <span class="whitespace-nowrap">Created {formatDate(key.createdAt)}</span>
  {/snippet}
  {#snippet actions()}
    {#if detail.manageable}
      <Button variant="outline" onclick={openEdit}><PencilIcon data-icon="inline-start" />Edit</Button>
      <Button variant="outline" onclick={() => open("limit")}>
        <GaugeIcon data-icon="inline-start" />Set rate limit
      </Button>
      {#if key.enabled}
        <Button variant="outline" onclick={() => open("disable")}>
          <PowerOffIcon data-icon="inline-start" />Disable
        </Button>
      {:else if detail.canEnable}
        <Button variant="outline" onclick={() => open("enable")}><PowerIcon data-icon="inline-start" />Enable</Button>
      {/if}
      <Button variant="destructive" onclick={() => open("delete")}>
        <Trash2Icon data-icon="inline-start" />Delete
      </Button>
    {:else}
      <p class="text-sm text-muted-foreground">
        Only head moderators and admins who outrank the owner can manage this key.
      </p>
    {/if}
  {/snippet}
</PageHeader>

<!-- eslint-disable svelte/no-navigation-without-resolve -- Resolved in links.ts, or the owner's external link. -->
<div class="grid items-start gap-4 lg:grid-cols-2">
  <div class="flex min-w-0 flex-col gap-4">
    <Panel title="Usage and limits">
      <dl class="flex flex-col gap-2 text-sm">
        <Fact label="Owner">
          <a
            class="inline-flex max-w-full font-medium underline-offset-4 hover:underline"
            href={userHref(detail.owner.id)}>
            <Person name={detail.owner.name} image={detail.owner.image} />
          </a>
        </Fact>
        <Fact label="Rate limit" class="tabular-nums">
          {key.rateLimitEnabled && key.rateLimitMax
            ? `${formatNumber(key.rateLimitMax)} per ${(key.rateLimitTimeWindow ?? 300_000) / 60_000} minutes`
            : "None"}
        </Fact>
        <Fact label="Requests" class="tabular-nums">{formatNumber(key.requestCount)}</Fact>
        <Fact label="Last used">{key.lastRequest ? formatDateTime(key.lastRequest) : "Never"}</Fact>
        <Fact label="Expires">{key.expiresAt ? formatDate(key.expiresAt) : "Never"}</Fact>
        <Fact label="Scopes">
          {#each key.scopes as scope (scope)}
            <Badge variant="outline">{API_KEY_SCOPES[scope].label}</Badge>
          {:else}
            None
          {/each}
        </Fact>
        {#if Object.keys(key.metadata).length}
          <Fact label="Metadata">
            <pre class="overflow-x-auto rounded-lg bg-foreground/5 p-3 font-mono text-xs">{
              JSON.stringify(key.metadata, null, 2)
            }</pre>
          </Fact>
        {/if}
      </dl>
    </Panel>

    <Panel title="Access request">
      {#snippet actions()}
        {#if detail.request}
          <Button variant="outline" size="sm" href={accessRequestHref(detail.request.id)}>Open request</Button>
        {/if}
      {/snippet}
      {#if detail.request}
        <dl class="flex flex-col gap-2 text-sm">
          <Fact label="Project">{detail.request.name} <StatusBadge status={detail.request.status} /></Fact>
          <Fact label="Use case">{useCaseLabel(detail.request.useCase)}</Fact>
          <Fact label="Link">
            <a
              class="wrap-anywhere underline underline-offset-4"
              href={detail.request.url}
              target="_blank"
              rel="noopener noreferrer nofollow">
              {detail.request.url}<ExternalLinkIcon class="ms-1 inline size-3.5" />
            </a>
          </Fact>
        </dl>
        <p class="text-sm wrap-anywhere whitespace-pre-line text-muted-foreground">{detail.request.description}</p>
      {:else}
        <p class="text-sm text-muted-foreground">This key isn’t linked to an access request.</p>
      {/if}
    </Panel>
  </div>

  {#if detail.history}
    <Panel title="Staff history" description="The last 20 staff actions on this key.">
      <AuditList entries={detail.history} />
    </Panel>
  {/if}
</div>
<!-- eslint-enable svelte/no-navigation-without-resolve -->

<Dialog.Root bind:open={editOpen}>
  <Dialog.Content class="max-h-[calc(100svh-2rem)] overflow-y-auto">
    <form
      class="flex flex-col gap-6"
      {...editForm.enhance(async ({ submit }) => {
        try {
          if (await submit()) {
            editOpen = false;
            opened = "";
            toast.success("Key updated.");
            return;
          }
          await focusInvalid();
          // Refused as outdated, so opening it again has to show the new values.
          if (editForm.fields.issues()) await getApiKeyDetail(id).refresh();
        } catch (error) {
          toast.error(errorMessage(error, "Unable to update the key. Please try again."));
        }
      })}>
      <Dialog.Header>
        <Dialog.Title>Edit key</Dialog.Title>
        <Dialog.Description>
          Changes apply right away and carry over when the owner regenerates the key.
        </Dialog.Description>
      </Dialog.Header>
      <input {...editForm.fields.id.as("hidden", id)} />
      <input {...editForm.fields.revision.as("hidden", editForm.fields.revision.value() ?? key.revision)} />
      <Field.FieldGroup>
        <Field.Field data-invalid={!!editForm.fields.name.issues()}>
          <Field.FieldLabel for="key-name">Name</Field.FieldLabel>
          <Input
            id="key-name"
            {...editForm.fields.name.as("text")}
            aria-describedby="key-name-error"
            maxlength={32}
            required />
          <div id="key-name-error"><Field.FieldError errors={editForm.fields.name.issues()} /></div>
        </Field.Field>
        <Field.FieldSet>
          <Field.FieldLegend variant="label">Scopes</Field.FieldLegend>
          {#each scopes as scope (scope)}
            <Field.Field orientation="horizontal">
              <Checkbox
                id="key-scope-{scope}"
                name={editForm.fields.scopes.as("checkbox", scope).name}
                value={scope}
                bind:checked={
                  () => !!editForm.fields.scopes.value()?.includes(scope),
                  (checked) => {
                    const others = (editForm.fields.scopes.value() ?? []).filter((other) => other !== scope);
                    editForm.fields.scopes.set(checked ? [...others, scope] : others);
                  }
                } />
              <Field.FieldContent>
                <Field.FieldLabel for="key-scope-{scope}" class="font-normal">
                  {API_KEY_SCOPES[scope].label}
                </Field.FieldLabel>
                <Field.FieldDescription>{API_KEY_SCOPES[scope].description}</Field.FieldDescription>
              </Field.FieldContent>
            </Field.Field>
          {/each}
          <Field.FieldError errors={editForm.fields.scopes.issues()} />
        </Field.FieldSet>
        <Field.Field data-invalid={!!editForm.fields.metadata.issues()}>
          <Field.FieldLabel for="key-metadata">Metadata</Field.FieldLabel>
          <Textarea
            id="key-metadata"
            class="font-mono text-xs"
            {...editForm.fields.metadata.as("text")}
            aria-describedby="key-metadata-error"
            rows={5}
            placeholder={'{ "notes": "…" }'} />
          <Field.FieldDescription>
            A JSON object for staff notes or project details. The owner can’t see it.
          </Field.FieldDescription>
          <div id="key-metadata-error"><Field.FieldError errors={editForm.fields.metadata.issues()} /></div>
        </Field.Field>
        <Field.Field>
          <Field.FieldLabel for="key-edit-note">Staff note (optional)</Field.FieldLabel>
          <Textarea id="key-edit-note" {...editForm.fields.note.as("text")} rows={2} maxlength={1000} />
          <Field.FieldDescription>Saved in the audit log. The owner can’t see it.</Field.FieldDescription>
        </Field.Field>
        <Field.FieldError errors={editForm.fields.issues()} />
      </Field.FieldGroup>
      <Dialog.Footer>
        <Button
          type="button"
          variant="outline"
          onclick={() => {
            editOpen = false;
            opened = "";
            cancelled++;
          }}>
          Cancel
        </Button>
        <ActionButton type="submit" busy={!!editForm.pending}>Save changes</ActionButton>
      </Dialog.Footer>
    </form>
  </Dialog.Content>
</Dialog.Root>

<KeyActionDialog bind:action updates={[getApiKeyDetail(id)]} ondeleted={backToList} />
