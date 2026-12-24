import { loadOldStorageKey } from "$ctx/utils";
import { PersistedState } from "runed";
import { createContext, untrack } from "svelte";

interface RecentSearchData {
  uuid?: string;
  ign: string;
}

const MAX_RECENT_SEARCHES = 5;

export class RecentSearchesContext {
  #data = new PersistedState<RecentSearchData[]>("skycryptRecentSearches", []);

  constructor() {
    $effect.pre(() => {
      untrack(() => {
        this.loadOldRecentSearches();
      });
    });
  }

  get current() {
    return this.#data.current;
  }

  set current(value: RecentSearchData[]) {
    this.#data.current = value;
  }

  add(search: RecentSearchData) {
    const ign = search.ign.toLowerCase();
    this.current = [search, ...this.current.filter((s) => s.ign.toLowerCase() !== ign)].slice(0, MAX_RECENT_SEARCHES);
  }

  loadOldRecentSearches() {
    loadOldStorageKey("recentSearches", (value: RecentSearchData[]) => {
      this.current = value;
    });
  }
}

const [getRecentSearches, setRecentSearches] = createContext<RecentSearchesContext>();

function initRecentSearches() {
  const recentSearches = new RecentSearchesContext();
  setRecentSearches(recentSearches);
  return recentSearches;
}

export { getRecentSearches, initRecentSearches };
