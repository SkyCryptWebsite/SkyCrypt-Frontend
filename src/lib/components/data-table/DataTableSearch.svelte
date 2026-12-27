<script lang="ts">
  import { beforeNavigate } from "$app/navigation";
  import * as InputGroup from "$ui/input-group";
  import SearchIcon from "@lucide/svelte/icons/search";
  import { onDestroy } from "svelte";

  type Props = { value: string; onSearch: (value: string) => void; placeholder: string; label: string };

  let { value, onSearch, placeholder, label }: Props = $props();
  // svelte-ignore state_referenced_locally
  let text = $state(value);
  // svelte-ignore state_referenced_locally
  let sent = value;
  // Only changes from elsewhere, like Back: writing our own value back would drop what was typed since.
  $effect.pre(() => {
    if (value !== sent) text = sent = value;
  });
  let timeout: ReturnType<typeof setTimeout> | undefined;

  // It sets search params of the current page, which would cancel a navigation to another one.
  beforeNavigate(({ from, to }) => {
    if (from?.url.pathname !== to?.url.pathname) clearTimeout(timeout);
  });
  onDestroy(() => clearTimeout(timeout));

  function debounce(next: string) {
    clearTimeout(timeout);
    timeout = setTimeout(() => onSearch((sent = next.trim())), 300);
  }
</script>

<InputGroup.Root class="w-full xl:max-w-xs">
  <InputGroup.Addon><SearchIcon /></InputGroup.Addon>
  <InputGroup.Input
    type="search"
    bind:value={text}
    {placeholder}
    maxlength={100}
    aria-label={label}
    oninput={(event) => debounce(event.currentTarget.value)} />
</InputGroup.Root>
