<script lang="ts">
  import { resolve } from "$app/paths";
  import * as Avatar from "$ui/avatar";
  import { Badge } from "$ui/badge";
  import { Button } from "$ui/button";
  import * as Empty from "$ui/empty";
  import * as Item from "$ui/item";
  import { formatAgo } from "#lib/components/dashboard/format";
  import { getMinecraftAccounts } from "./minecraft.remote";

  const accounts = $derived(await getMinecraftAccounts());
</script>

{#if accounts.length}
  <Item.Group class="gap-2">
    {#each accounts as account (`${account.accountId}:${account.uuid}`)}
      <Item.Root variant="outline" size="sm">
        <Item.Media>
          <Avatar.Root class="size-10 rounded-none after:hidden">
            <Avatar.Image class="rounded-none" src="https://nmsr.nickac.dev/face/{account.uuid}?width=128" alt="" />
            <Avatar.Fallback class="rounded-none">{account.username.slice(0, 2).toUpperCase()}</Avatar.Fallback>
          </Avatar.Root>
        </Item.Media>
        <Item.Content class="min-w-0">
          <Item.Title class="flex-wrap">
            {account.username}
            {#if account.primary}<Badge variant="outline">Primary</Badge>{/if}
          </Item.Title>
          <Item.Description>Synced {formatAgo(account.syncedAt)}</Item.Description>
        </Item.Content>
        <Item.Actions>
          <Button
            variant="outline"
            href={resolve("/stats/[ign=ign]/[[profile=profile]]", { ign: account.username })}
            aria-label={`View stats of ${account.username}`}>
            View stats
          </Button>
        </Item.Actions>
      </Item.Root>
    {/each}
  </Item.Group>
{:else}
  <Empty.Root class="border">
    <Empty.Header>
      <Empty.Title>No accounts found on MC-ID</Empty.Title>
      <Empty.Description>Add your Minecraft account on MC-ID, then sync.</Empty.Description>
    </Empty.Header>
  </Empty.Root>
{/if}
