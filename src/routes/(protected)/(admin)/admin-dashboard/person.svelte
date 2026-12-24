<script lang="ts" module>
  import type { PublicProfile } from "$types";

  export const profilePerson = (profile: PublicProfile | null) => ({
    name: profile?.name ?? "Deleted user",
    image: profile?.avatarUrl
  });
</script>

<script lang="ts">
  import * as Avatar from "$ui/avatar";
  import { cn } from "$utils";

  type Props = { name: string; image?: string | null; class?: string };

  let { name, image, class: className }: Props = $props();
</script>

<span class={cn("inline-flex max-w-full min-w-0 items-center gap-2 align-top", className)}>
  <Avatar.Root class="size-6 shrink-0" aria-hidden="true">
    {#if image}<Avatar.Image src={image} alt="" />{/if}
    <Avatar.Fallback class="text-[10px]">{name.slice(0, 2).toUpperCase()}</Avatar.Fallback>
  </Avatar.Root>
  <span
    class="max-w-44 truncate xl:max-w-72 @max-4xl:max-w-none @max-4xl:leading-5 @max-4xl:wrap-anywhere @max-4xl:whitespace-normal"
    title={name}>
    {name}
  </span>
</span>
