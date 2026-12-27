import type { RemoteQuery } from "$app/server";
import { createContext } from "svelte";
import type { IsHover } from "#lib/hooks/is-hover.svelte.js";
import type { IsMobile } from "#lib/hooks/is-mobile.svelte.js";
import type { CombinedOutput, ResourcePackConfig, StatData, StatsOutput } from "#lib/shared/api/orval-generated";

export type Enchantments = string[];

export class Source<T> {
  #read: () => T;

  constructor(read: () => T) {
    this.#read = read;
  }

  get current() {
    return this.#read();
  }
}

export type CombinedQuery = Pick<RemoteQuery<CombinedOutput>, "current" | "error" | "refresh">;

export class CombinedContext {
  #source: () => CombinedQuery | null;

  constructor(source: () => CombinedQuery | null = () => null) {
    this.#source = source;
  }

  /** Null until the query has loaded. */
  get current() {
    return this.#source()?.current ?? null;
  }

  get error() {
    return this.#source()?.error;
  }

  retry() {
    this.#source()
      ?.refresh()
      .catch(() => {});
  }
}

export const [getProfileContext, setProfileContext] = createContext<Source<StatsOutput>>();
export const [getAllStatsContext, setAllStatsContext] = createContext<Source<StatData[]>>();
export const [getEnchantmentsContext, setEnchantmentsContext] = createContext<Source<Enchantments>>();
export const [getCombinedContext, setCombinedContext] = createContext<CombinedContext>();
export const [getMobileContext, setMobileContext] = createContext<IsMobile>();
export const [getHoverContext, setHoverContext] = createContext<IsHover>();
export const [getPacksContext, setPacksContext] = createContext<Source<ResourcePackConfig[]>>();
