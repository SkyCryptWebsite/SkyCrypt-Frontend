import { loadOldStorageKey } from "$ctx/utils";
import * as devalue from "devalue";
import { log } from "evlog/client";
import { setTheme, theme as activeModeWatcherTheme, themeStorageKey } from "mode-watcher";
import { PersistedState } from "runed";
import { createContext, untrack } from "svelte";
import { FIRST_PARTY_THEMES, newThemeId } from "#lib/shared/themes/defaults";
import type { ThemeV5 } from "#lib/shared/themes/schema";

const ACTIVE_THEME_STORAGE_KEY = "skycryptActiveTheme";
themeStorageKey.current = ACTIVE_THEME_STORAGE_KEY;

// Brings Zod along, so it only loads for visitors who have or make a custom theme.
const importRuntime = async () => {
  const [{ ThemeEngine }, { themeV5Schema }] = await Promise.all([
    import("#lib/shared/themes/engine"),
    import("#lib/shared/themes/schema")
  ]);
  return { ThemeEngine, themeV5Schema };
};

function ignoreSkippedViewTransition(error: unknown): void {
  if (error instanceof DOMException && error.name === "AbortError") return;
  log.warn({ action: "theme.transition_failed", error });
}

function runThemeTransition(callback: () => void): void {
  if (!document.startViewTransition) {
    callback();
    return;
  }

  const transition = document.startViewTransition(callback);
  void transition.ready.catch(ignoreSkippedViewTransition);
  void transition.finished.catch(ignoreSkippedViewTransition);
}

export class ThemeContext {
  #themes = new PersistedState<unknown[]>("skycryptThemes", [], {
    serializer: { serialize: devalue.stringify, deserialize: devalue.parse }
  });

  #runtime = $state.raw<Awaited<ReturnType<typeof importRuntime>>>();

  constructor() {
    $effect.pre(() => {
      untrack(() => {
        this.#migrateOldTheme();
        void this.#restore();
      });
    });
    // Themes can also come from another tab.
    $effect(() => {
      if (this.#hasStoredThemes) this.#load().catch(() => {});
      this.#runtime?.ThemeEngine.syncRuntimeThemes(this.userThemes);
    });
  }

  get #hasStoredThemes(): boolean {
    return !Array.isArray(this.#themes.current) || this.#themes.current.length > 0;
  }

  async #load() {
    return (this.#runtime ??= await importRuntime());
  }

  async #restore(): Promise<void> {
    if (this.#hasStoredThemes) {
      try {
        await this.#load();
      } catch (error) {
        log.warn({ action: "theme.load_failed", error });
        return;
      }
      this.#normalizePersistedThemes();
    }
    this.#normalizeActiveThemeStorage();
  }

  get activeThemeId(): string {
    return activeModeWatcherTheme.current || "default";
  }

  set activeThemeId(id: string) {
    const resolvedId = this.#resolveTheme(id) ? id : "default";
    if (resolvedId === this.activeThemeId) setTheme(resolvedId);
    else runThemeTransition(() => setTheme(resolvedId));
  }

  get activeTheme(): ThemeV5 | null {
    return this.#resolveTheme(this.activeThemeId);
  }

  get allThemes(): ThemeV5[] {
    return [...FIRST_PARTY_THEMES, ...this.userThemes];
  }

  get userThemes(): ThemeV5[] {
    const schema = this.#runtime?.themeV5Schema;
    if (!schema || !Array.isArray(this.#themes.current)) return [];
    return this.#themes.current.filter((theme): theme is ThemeV5 => schema.safeParse(theme).success);
  }

  /** Throws for an invalid theme and for the id of a built-in one. */
  async saveTheme(theme: ThemeV5): Promise<void> {
    const { themeV5Schema } = await this.#load();
    const data = themeV5Schema.parse(theme);
    if (this.isFirstParty(data.metadata.id)) throw new Error("Built-in themes can't be replaced");

    const existingIndex = this.userThemes.findIndex((t) => t.metadata.id === theme.metadata.id);
    this.#themes.current = existingIndex >= 0 ? this.userThemes.with(existingIndex, data) : [...this.userThemes, data];
  }

  /** Saves a shared theme and returns its id, which is a new one when another theme here already uses it. */
  async importTheme(shared: ThemeV5): Promise<string> {
    await this.#load();
    const content = ({ modes, metadata }: ThemeV5) => JSON.stringify([modes, metadata.name, metadata.author]);
    const same = this.userThemes.find((theme) => content(theme) === content(shared));
    if (same) return same.metadata.id;

    const taken = this.#resolveTheme(shared.metadata.id);
    const theme = taken ? { ...shared, metadata: { ...shared.metadata, id: newThemeId() } } : shared;
    await this.saveTheme(theme);
    return theme.metadata.id;
  }

  deleteTheme(id: string): void {
    if (this.isFirstParty(id)) {
      log.warn({ action: "theme.delete_first_party", themeId: id });
      return;
    }

    this.#themes.current = this.userThemes.filter((t) => t.metadata.id !== id);

    if (this.activeThemeId === id) {
      setTheme("default");
    }
  }

  isFirstParty(id: string): boolean {
    return FIRST_PARTY_THEMES.some((t) => t.metadata.id === id);
  }

  #resolveTheme(id: string): ThemeV5 | null {
    return this.allThemes.find((t) => t.metadata.id === id) ?? null;
  }

  #normalizePersistedThemes(): void {
    if (!Array.isArray(this.#themes.current)) {
      this.#themes.current = [];
      return;
    }

    const validThemes = this.userThemes;
    if (devalue.stringify(validThemes) !== devalue.stringify(this.#themes.current)) {
      this.#themes.current = validThemes;
    }
  }

  #migrateOldTheme(): void {
    loadOldStorageKey("skycryptTheme", (oldThemeId: string) => {
      if (!localStorage.getItem(ACTIVE_THEME_STORAGE_KEY)) {
        localStorage.setItem(ACTIVE_THEME_STORAGE_KEY, oldThemeId);
      }
    });
  }

  #normalizeActiveThemeStorage(): void {
    const stored = localStorage.getItem(ACTIVE_THEME_STORAGE_KEY);
    if (!stored) {
      setTheme("default");
      return;
    }

    let activeId = stored;
    try {
      const parsed = devalue.parse(stored);
      if (typeof parsed === "string") {
        activeId = parsed;
      }
    } catch {
      try {
        const parsed = JSON.parse(stored);
        if (typeof parsed === "string") {
          activeId = parsed;
        }
      } catch {
        // Stored value is already a plain string.
      }
    }

    if (!this.#resolveTheme(activeId)) {
      activeId = "default";
    }

    localStorage.setItem(ACTIVE_THEME_STORAGE_KEY, activeId);
    setTheme(activeId);
  }
}

const [getThemeContext, setThemeContext] = createContext<ThemeContext>();

const initTheme = () => setThemeContext(new ThemeContext());

export { getThemeContext, initTheme };
