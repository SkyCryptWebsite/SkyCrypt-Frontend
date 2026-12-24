<script lang="ts">
  import * as Alert from "$ui/alert";
  import { Button } from "$ui/button";
  import * as Collapsible from "$ui/collapsible";
  import * as Field from "$ui/field";
  import { Input } from "$ui/input";
  import { Textarea } from "$ui/textarea";
  import { toast } from "svelte-sonner";
  import ActionButton from "#lib/components/dashboard/ActionButton.svelte";
  import { formatDate, formatDateTime, formatNumber } from "#lib/components/dashboard/format";
  import { rateLimitRequestSchema } from "#lib/shared/api-key-request";
  import { MAX_REQUESTED_RATE_LIMIT } from "#lib/shared/constants/developer";
  import { errorMessage } from "#lib/shared/error-message";
  import { submitRateLimitRequest, type getApiAccess } from "./developer.remote";

  let { access }: { access: Awaited<ReturnType<typeof getApiAccess>> } = $props();

  const { fields } = submitRateLimitRequest;
  const latest = $derived(access.rateLimitRequest);
  const current = $derived(access.key?.rateLimitMax ?? 0);
  const minutes = $derived((access.key?.rateLimitTimeWindow ?? 0) / 60_000);
  const reapplyAt = $derived(access.rateLimitReapplyAt && new Date(access.rateLimitReapplyAt));
  const canRequest = $derived(latest?.status !== "pending" && (!reapplyAt || reapplyAt <= new Date()));
  const submitting = $derived(!!submitRateLimitRequest.pending);
  const formIssues = $derived(fields.allIssues()?.filter(({ path }) => path.length === 0));
</script>

<section class="flex flex-col gap-3 border-t pt-4" aria-labelledby="rate-limit-heading">
  <h3 id="rate-limit-heading" class="font-medium">Rate limit</h3>
  <p class="text-sm text-muted-foreground tabular-nums">
    Your key allows {formatNumber(current)} requests per {minutes} minutes.
  </p>

  {#if latest?.status === "pending"}
    <Alert.Root role="note" class="bg-transparent">
      <Alert.Title>We’re reviewing your request for a higher limit</Alert.Title>
      <Alert.Description class="tabular-nums">
        You asked for {formatNumber(latest.requestedMax)} requests per {minutes} minutes on
        {formatDate(latest.createdAt)}.
      </Alert.Description>
    </Alert.Root>
  {:else if latest?.status === "denied"}
    <Alert.Root
      role="note"
      variant="destructive"
      class="bg-transparent *:data-[slot=alert-description]:text-foreground">
      <Alert.Title>Your request for a higher limit was denied</Alert.Title>
      <Alert.Description>
        {#if latest.reviewNote}<p class="wrap-anywhere whitespace-pre-line">{latest.reviewNote}</p>{/if}
        {#if reapplyAt && !canRequest}<p>You can ask again after {formatDateTime(reapplyAt)}.</p>{/if}
      </Alert.Description>
    </Alert.Root>
  {:else if latest?.status === "approved" && latest.reviewNote}
    <Alert.Root role="note" class="bg-transparent">
      <Alert.Title>Note from SkyCrypt</Alert.Title>
      <Alert.Description class="wrap-anywhere whitespace-pre-line">{latest.reviewNote}</Alert.Description>
    </Alert.Root>
  {/if}

  {#if canRequest}
    <Collapsible.Root>
      <Collapsible.Trigger>
        {#snippet child({ props })}
          <Button variant="outline" class="w-fit" {...props}>Request a higher limit</Button>
        {/snippet}
      </Collapsible.Trigger>
      <Collapsible.Content class="pt-4">
        <form
          {...submitRateLimitRequest.preflight(rateLimitRequestSchema).enhance(async ({ submit }) => {
            try {
              if (await submit()) toast.success("Rate limit request sent. We’ll review it soon.");
            } catch (error) {
              toast.error(errorMessage(error, "Unable to send your request. Please try again."));
            }
          })}>
          <Field.FieldGroup>
            <Field.Field data-invalid={!!fields.requestedMax.issues()} data-disabled={submitting}>
              <Field.FieldLabel for="rate-limit-max">Requests per {minutes} minutes</Field.FieldLabel>
              <Input
                id="rate-limit-max"
                aria-describedby="rate-limit-max-error"
                {...fields.requestedMax.as("number")}
                required
                min={current + 1}
                max={MAX_REQUESTED_RATE_LIMIT}
                step={1}
                class="tabular-nums"
                disabled={submitting} />
              <div id="rate-limit-max-error"><Field.FieldError errors={fields.requestedMax.issues()} /></div>
            </Field.Field>

            <Field.Field data-invalid={!!fields.reason.issues()} data-disabled={submitting}>
              <Field.FieldLabel for="rate-limit-reason">Why do you need more?</Field.FieldLabel>
              <Textarea
                id="rate-limit-reason"
                {...fields.reason.as("text")}
                required
                maxlength={1000}
                rows={4}
                disabled={submitting}
                aria-describedby="rate-limit-reason-help rate-limit-reason-error" />
              <Field.FieldDescription id="rate-limit-reason-help">
                Describe your traffic, for example how many users or profiles you look up and how you cache results.
                <span class="tabular-nums">({fields.reason.value()?.length ?? 0}/1000)</span>
              </Field.FieldDescription>
              <div id="rate-limit-reason-error"><Field.FieldError errors={fields.reason.issues()} /></div>
            </Field.Field>

            <Field.FieldError errors={formIssues} />

            <ActionButton type="submit" class="w-fit" busy={submitting}>
              {submitting ? "Sending…" : "Send request"}
            </ActionButton>
          </Field.FieldGroup>
        </form>
      </Collapsible.Content>
    </Collapsible.Root>
  {/if}
</section>
