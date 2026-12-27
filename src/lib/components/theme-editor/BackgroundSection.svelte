<script lang="ts">
  import { Input } from "$ui/input";
  import { Label } from "$ui/label";
  import type { ThemeModeName, ThemeV5 } from "#lib/shared/themes/schema";

  let {
    workingTheme = $bindable(),
    editingMode
  }: {
    workingTheme: ThemeV5;
    editingMode: ThemeModeName;
  } = $props();

  function setPageBackground(url: string) {
    workingTheme.modes[editingMode].extras ??= {};
    workingTheme.modes[editingMode].extras!.pageBackground = url ? { url } : undefined;
  }
</script>

<div class="flex flex-col gap-1.5">
  <Label for="page-bg-url" class="text-xs font-semibold text-foreground/80">Image URL</Label>
  <p class="text-[10px] text-muted-foreground">Must start with https://</p>
  <Input
    id="page-bg-url"
    type="url"
    value={workingTheme.modes[editingMode].extras?.pageBackground?.url ?? ""}
    oninput={(e) => setPageBackground(e.currentTarget.value)}
    placeholder="https://imgur.com/..."
    pattern="^https://.*" />
</div>
