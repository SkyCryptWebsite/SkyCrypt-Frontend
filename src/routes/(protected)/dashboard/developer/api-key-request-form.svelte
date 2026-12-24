<script lang="ts">
  import { resolve } from "$app/paths";
  import { Checkbox } from "$ui/checkbox";
  import * as Field from "$ui/field";
  import { Input } from "$ui/input";
  import * as Select from "$ui/select";
  import { Textarea } from "$ui/textarea";
  import { toast } from "svelte-sonner";
  import Captcha from "#lib/components/Captcha.svelte";
  import ActionButton from "#lib/components/dashboard/ActionButton.svelte";
  import { focusInvalid } from "#lib/components/dashboard/focus";
  import { apiKeyRequestSchema, needsProof } from "#lib/shared/api-key-request";
  import { API_USE_CASES, type ApiUseCase } from "#lib/shared/constants/developer";
  import { errorMessage } from "#lib/shared/error-message";
  import { submitApiKeyRequest } from "./developer.remote";

  const { fields } = submitApiKeyRequest;
  let captchaToken = $state<string>();
  // Turnstile tokens are single-use, so a failed submit needs a fresh widget.
  let captchaKey = $state(0);

  const submitting = $derived(!!submitApiKeyRequest.pending);
  const formIssues = $derived(fields.allIssues()?.filter(({ path }) => path.length === 0));
  const useCase = $derived(fields.useCase.value());

  // Not derived from the value: while typing, every repository link starts as a profile link.
  let askProof = $state(needsProof(fields.url.value() ?? ""));

  function resetCaptcha() {
    captchaToken = undefined;
    captchaKey++;
  }
</script>

<form
  id="api-request-form"
  {...submitApiKeyRequest.preflight(apiKeyRequestSchema).enhance(async ({ submit }) => {
    try {
      if (await submit()) toast.success("Request sent. We’ll review it soon.");
      else {
        resetCaptcha();
        // Disabled fields can’t take focus, and these are until this callback returns.
        setTimeout(() => focusInvalid("#api-request-form"));
      }
    } catch (error) {
      toast.error(errorMessage(error, "Unable to send your request. Please try again."));
      resetCaptcha();
    }
  })}>
  <Field.FieldGroup>
    <Field.Field data-invalid={!!fields.name.issues()} data-disabled={submitting}>
      <Field.FieldLabel for="api-request-name">Project name</Field.FieldLabel>
      <Input
        id="api-request-name"
        aria-describedby="api-request-name-error"
        {...fields.name.as("text")}
        required
        maxlength={32}
        disabled={submitting} />
      <div id="api-request-name-error"><Field.FieldError errors={fields.name.issues()} /></div>
    </Field.Field>

    <Field.Field data-invalid={!!fields.useCase.issues()} data-disabled={submitting}>
      <Field.FieldLabel for="api-request-use-case">What are you building?</Field.FieldLabel>
      <Select.Root
        type="single"
        name={fields.useCase.as("select").name}
        value={useCase ?? ""}
        onValueChange={(value) => fields.useCase.set(value as ApiUseCase)}
        disabled={submitting}>
        <Select.Trigger
          id="api-request-use-case"
          aria-describedby="api-request-use-case-error"
          class="w-full"
          aria-invalid={fields.useCase.as("select")["aria-invalid"]}>
          {API_USE_CASES.find(({ value }) => value === useCase)?.label ?? "Choose a project type"}
        </Select.Trigger>
        <Select.Content>
          {#each API_USE_CASES as option (option.value)}
            <Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
          {/each}
        </Select.Content>
      </Select.Root>
      <div id="api-request-use-case-error"><Field.FieldError errors={fields.useCase.issues()} /></div>
    </Field.Field>

    <Field.Field data-invalid={!!fields.url.issues()} data-disabled={submitting}>
      <Field.FieldLabel for="api-request-url">Website or GitHub link</Field.FieldLabel>
      <Input
        id="api-request-url"
        {...fields.url.as("url")}
        onchange={(event) => (askProof = needsProof(event.currentTarget.value))}
        required
        maxlength={300}
        placeholder="https://github.com/username/project"
        disabled={submitting}
        aria-describedby="api-request-url-description api-request-url-error" />
      <Field.FieldDescription id="api-request-url-description">
        Use a link that opens without signing in. If your project is private, link your GitHub profile instead.
      </Field.FieldDescription>
      <div id="api-request-url-error"><Field.FieldError errors={fields.url.issues()} /></div>
    </Field.Field>

    <Field.Field data-invalid={!!fields.description.issues()} data-disabled={submitting}>
      <Field.FieldLabel for="api-request-description">Description</Field.FieldLabel>
      <Textarea
        id="api-request-description"
        {...fields.description.as("text")}
        required
        maxlength={1000}
        rows={5}
        disabled={submitting}
        aria-describedby="api-request-description-help api-request-description-error" />
      <Field.FieldDescription id="api-request-description-help">
        Tell us what your project does, which data it needs and roughly how many requests it will make.
        <span class="tabular-nums">({fields.description.value()?.length ?? 0}/1000)</span>
      </Field.FieldDescription>
      <div id="api-request-description-error"><Field.FieldError errors={fields.description.issues()} /></div>
    </Field.Field>

    {#if askProof}
      <Field.Field data-invalid={!!fields.proof.issues()} data-disabled={submitting}>
        <Field.FieldLabel for="api-request-proof">What can you show us?</Field.FieldLabel>
        <Textarea
          id="api-request-proof"
          {...fields.proof.as("text")}
          required
          maxlength={1000}
          rows={3}
          disabled={submitting}
          aria-describedby="api-request-proof-help api-request-proof-error" />
        <Field.FieldDescription id="api-request-proof-help">
          Your GitHub profile doesn’t show this project. Add a link to a screenshot or a short video, or paste some of
          your code. If you haven’t started yet, tell us how you plan to build it.
        </Field.FieldDescription>
        <div id="api-request-proof-error"><Field.FieldError errors={fields.proof.issues()} /></div>
      </Field.Field>
    {/if}

    {#if useCase === "mod"}
      <Field.Field data-invalid={!!fields.keyLocation.issues()} data-disabled={submitting}>
        <Field.FieldLabel for="api-request-key-location">Where will you keep the API key?</Field.FieldLabel>
        <Textarea
          id="api-request-key-location"
          {...fields.keyLocation.as("text")}
          required
          maxlength={500}
          rows={3}
          disabled={submitting}
          aria-describedby="api-request-key-location-help api-request-key-location-error" />
        <Field.FieldDescription id="api-request-key-location-help">
          Players can copy a key that is inside a mod. Tell us about the server that keeps the key and calls our API for
          your mod.
        </Field.FieldDescription>
        <div id="api-request-key-location-error"><Field.FieldError errors={fields.keyLocation.issues()} /></div>
      </Field.Field>
    {/if}

    <Field.Field orientation="horizontal" data-invalid={!!fields.acceptTerms.issues()} data-disabled={submitting}>
      <Checkbox
        id="api-request-terms"
        aria-describedby="api-request-terms-error"
        name={fields.acceptTerms.as("checkbox").name}
        aria-invalid={fields.acceptTerms.as("checkbox")["aria-invalid"]}
        disabled={submitting}
        bind:checked={() => !!fields.acceptTerms.value(), (checked) => fields.acceptTerms.set(checked)} />
      <Field.FieldContent>
        <Field.FieldLabel for="api-request-terms" class="block font-normal">
          I’ve read and agree to the
          <a href={resolve("/(pages)/api-policy")} target="_blank" class="font-medium underline underline-offset-4">
            API Policy
          </a>,
          <a
            href={resolve("/(pages)/terms-of-service")}
            target="_blank"
            class="font-medium underline underline-offset-4">
            Terms of Service
          </a>
          and
          <a href={resolve("/(pages)/privacy-policy")} target="_blank" class="font-medium underline underline-offset-4">
            Privacy Policy
          </a>.
        </Field.FieldLabel>
        <div id="api-request-terms-error"><Field.FieldError errors={fields.acceptTerms.issues()} /></div>
      </Field.FieldContent>
    </Field.Field>

    <Field.Field data-invalid={!!fields._captchaToken.issues()}>
      <input {...fields._captchaToken.as("hidden", captchaToken ?? "")} />
      {#key captchaKey}
        <Captcha bind:turnstileToken={captchaToken} />
      {/key}
      <Field.FieldError errors={fields._captchaToken.issues()} />
    </Field.Field>

    <Field.FieldError errors={formIssues} />

    <ActionButton type="submit" class="w-fit" busy={submitting}>
      {submitting ? "Sending…" : "Send request"}
    </ActionButton>
  </Field.FieldGroup>
</form>
