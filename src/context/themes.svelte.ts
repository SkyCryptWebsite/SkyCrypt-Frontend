import { loadOldStorageKey } from "$ctx/utils";
import * as devalue from "devalue";
import { log } from "evlog/client";
import { setTheme, theme as activeModeWatcherTheme, themeStorageKey } from "mode-watcher";
import { PersistedState } from "runed";
import { createContext, untrack } from "svelte";
import { FIRST_PARTY_THEMES } from "#lib/shared/themes/defaults";
import { ThemeEngine } from "#lib/shared/themes/engine";
import { themeV5Schema, type ThemeV5 } from "#lib/shared/themes/schema";

const ACTIVE_THEME_STORAGE_KEY = "skycryptActiveTheme";
themeStorageKey.current = ACTIVE_THEME_STORAGE_KEY;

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

  constructor() {
    $effect.pre(() => {
      untrack(() => {
        this.#migrateOldTheme();
        this.#normalizePersistedThemes();
        this.#normalizeActiveThemeStorage();
        ThemeEngine.syncRuntimeThemes(this.userThemes);
      });
    });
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
    if (!Array.isArray(this.#themes.current)) return [];
    return this.#themes.current.filter((theme): theme is ThemeV5 => themeV5Schema.safeParse(theme).success);
  }

  saveTheme(theme: ThemeV5): void {
    const result = themeV5Schema.safeParse(theme);
    if (!result.success) {
      log.warn({ action: "theme.save_invalid", error: result.error });
      return;
    }

    if (this.isFirstParty(theme.metadata.id)) {
      log.warn({ action: "theme.save_first_party", themeId: theme.metadata.id });
      return;
    }

    const existingIndex = this.userThemes.findIndex((t) => t.metadata.id === theme.metadata.id);
    this.#themes.current =
      existingIndex >= 0 ? this.userThemes.with(existingIndex, result.data) : [...this.userThemes, result.data];

    ThemeEngine.syncRuntimeThemes(this.userThemes);
  }

  deleteTheme(id: string): void {
    if (this.isFirstParty(id)) {
      log.warn({ action: "theme.delete_first_party", themeId: id });
      return;
    }

    this.#themes.current = this.userThemes.filter((t) => t.metadata.id !== id);
    ThemeEngine.syncRuntimeThemes(this.userThemes);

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

    const validThemes = this.#themes.current.flatMap((theme) => themeV5Schema.safeParse(theme).data ?? []);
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
