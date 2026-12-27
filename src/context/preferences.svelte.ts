import { browser } from "$app/env";
import { loadOldStorageKey } from "$ctx/utils";
import { PersistedState } from "runed";
import { createContext, untrack } from "svelte";
import { sections } from "#lib/sections/constants";
import type { SectionID } from "#lib/sections/types";
import { isGraphicsAccelerationAvailable } from "#lib/shared/graphics-acceleration";
import { isHolidayForced } from "#lib/shared/holiday";

interface PreferencesData {
  sectionOrder: SectionID[];
  performanceMode: boolean;
  keybind: string;
  showGlint: boolean;
  rainbowEnchantments: boolean;
  mctooltip: boolean;
  festive: boolean;
}

export class PreferencesContext {
  #data = new PersistedState<PreferencesData>("skycryptPreferences", {
    sectionOrder: [...sections],
    performanceMode: false,
    keybind: "/",
    showGlint: true,
    rainbowEnchantments: false,
    mctooltip: false,
    festive: true
  });
  readonly performanceModeForced = browser && !isGraphicsAccelerationAvailable();

  constructor() {
    $effect.pre(() => {
      untrack(() => {
        this.loadOldSettings();
        this.sectionOrder = this.#data.current.sectionOrder;
        // Apply document-level styling flags on load.
        this.applyPerformanceMode();
        this.rainbowEnchantments = !!this.rainbowEnchantments;
      });
    });
  }

  get sectionOrder() {
    return this.#data.current.sectionOrder;
  }

  set sectionOrder(value: SectionID[]) {
    const known = value.flatMap((s) => sections.find(({ id }) => id === s.id) ?? []);
    const sectionOrder = [...known, ...sections].filter((s, i, all) => all.indexOf(s) === i);
    this.#data.current = { ...this.#data.current, sectionOrder };
  }

  get performanceMode() {
    return this.#data.current.performanceMode || this.performanceModeForced;
  }

  set performanceMode(value: boolean) {
    if (!value && this.performanceModeForced) return;
    this.#data.current = { ...this.#data.current, performanceMode: value };
    this.applyPerformanceMode();
  }

  applyPerformanceMode() {
    document.documentElement.dataset.performance = this.performanceMode ? "true" : "false";
  }

  get keybind() {
    return this.#data.current.keybind;
  }

  set keybind(value: string) {
    this.#data.current = { ...this.#data.current, keybind: value };
  }

  get showGlint() {
    return this.#data.current.showGlint;
  }

  set showGlint(value: boolean) {
    this.#data.current = { ...this.#data.current, showGlint: value };
  }

  get rainbowEnchantments() {
    return this.#data.current.rainbowEnchantments;
  }

  set rainbowEnchantments(value: boolean) {
    this.#data.current = { ...this.#data.current, rainbowEnchantments: value };
    document.documentElement.dataset.rainbow = value ? "true" : "false";
  }

  get mctooltip() {
    return this.#data.current.mctooltip;
  }

  set mctooltip(value: boolean) {
    this.#data.current = { ...this.#data.current, mctooltip: value };
  }

  get festive() {
    // Stored preferences from before this key existed lack it, so missing means on.
    return this.#data.current.festive !== false || this.festiveForced;
  }

  set festive(value: boolean) {
    if (!value && this.festiveForced) return;
    this.#data.current = { ...this.#data.current, festive: value };
  }

  get festiveForced() {
    return isHolidayForced();
  }

  loadOldSettings() {
    loadOldStorageKey("sectionOrderPreferences", (value: SectionID[]) => {
      this.sectionOrder = value;
    });
    loadOldStorageKey("performanceMode", (value: boolean) => {
      this.performanceMode = typeof value === "string" ? value === "true" : value;
    });
    loadOldStorageKey("keybind", (value: string) => {
      this.keybind = value;
    });
    loadOldStorageKey("showGlint", (value: boolean) => {
      this.showGlint = typeof value === "string" ? value === "true" : value;
    });
    loadOldStorageKey("rainbowEnchantments", (value: boolean) => {
      this.rainbowEnchantments = typeof value === "string" ? value === "true" : value;
    });
  }
}

const [getPreferences, setPreferences] = createContext<PreferencesContext>();

const initPreferences = () => setPreferences(new PreferencesContext());

export { getPreferences, initPreferences };
