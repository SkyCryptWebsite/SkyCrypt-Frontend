import { browser } from "$app/env";
import { PersistedState } from "runed";
import { createContext } from "svelte";
import type { ResourcePackConfig } from "#lib/shared/api/orval-generated";
import { readEnabledPacksCookie, writeEnabledPacksCookie } from "#lib/shared/resource-packs";

const ENABLED_PACKS_STORAGE_KEY = "skycryptEnabledPacks";

export function reconcileEnabledPacks(enabledPacks: string[], availablePackIds: string[]): string[] {
  return enabledPacks.filter((id, i) => availablePackIds.includes(id) && enabledPacks.indexOf(id) === i);
}

export class EnabledPacksContext {
  #data = new PersistedState<string[] | null>(ENABLED_PACKS_STORAGE_KEY, null);
  #initial = $state.raw<string[] | null>(null);

  get current() {
    return this.#data.current ?? [];
  }

  set current(value: string[]) {
    this.#data.current = value;
    writeEnabledPacksCookie(value);
  }

  get initialized() {
    return this.#initial !== null;
  }

  get hasChanged() {
    return this.#initial !== null && JSON.stringify(this.current) !== JSON.stringify(this.#initial);
  }

  configure(resourcePacks: ResourcePackConfig[]) {
    // An empty catalog is a backend failure, and saving [] would clear the visitor's choice.
    if (!browser || this.initialized || !resourcePacks.length) return;

    const defaultPackIds = resourcePacks.flatMap((pack) => (pack.id ? [pack.id] : []));
    const reconciledPacks = reconcileEnabledPacks(
      this.#data.current ?? readEnabledPacksCookie() ?? defaultPackIds,
      defaultPackIds
    );
    this.current = reconciledPacks;
    this.#initial = reconciledPacks;
  }
}

const [getEnabledPacks, setEnabledPacks] = createContext<EnabledPacksContext>();

const initEnabledPacks = () => setEnabledPacks(new EnabledPacksContext());

export { getEnabledPacks, initEnabledPacks };
