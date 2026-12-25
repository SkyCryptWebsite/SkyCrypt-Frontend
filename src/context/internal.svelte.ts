import type { Snippet } from "svelte";
import { createContext } from "svelte";
import { SettingsTab } from "#lib/components/header/types";
import { sections } from "#lib/sections/constants";
import type { SectionName } from "#lib/sections/types";
import type { StrippedItem } from "#lib/shared/api/orval-generated";

export const DEFAULT_SKIN_SIZE = 30;

interface InternalStateData {
  tabValue: SectionName;
  showItem: boolean;
  content: Snippet | undefined;
  openCommand: boolean;
  themeEditorOpen: boolean;
  themeEditorId: string | null;
  settingsOpen: boolean;
  settingsTab: SettingsTab;
  navbarPinned: boolean;
  skinSize: number;
  skinResizing: boolean;
}

export class InternalStateContext {
  #data = $state<InternalStateData>({
    tabValue: sections[0].name,
    showItem: false,
    content: undefined,
    openCommand: false,
    themeEditorOpen: false,
    themeEditorId: null,
    settingsOpen: false,
    settingsTab: SettingsTab.Packs,
    navbarPinned: false,
    skinSize: DEFAULT_SKIN_SIZE,
    skinResizing: false
  });
  // Raw: items are only ever replaced, and deep state would proxy every item inside a backpack.
  #itemContent = $state.raw<StrippedItem | undefined>();
  #itemContentSpecial = $state.raw<StrippedItem | undefined>();
  #commandOpened = $state(false);

  get tabValue() {
    return this.#data.tabValue;
  }

  set tabValue(value: SectionName) {
    this.#data.tabValue = value;
  }

  get showItem() {
    return this.#data.showItem;
  }

  set showItem(value: boolean) {
    this.#data.showItem = value;
  }

  get itemContent() {
    return this.#itemContent;
  }

  set itemContent(value: StrippedItem | undefined) {
    this.#itemContent = value;
  }

  get itemContentSpecial() {
    return this.#itemContentSpecial;
  }

  set itemContentSpecial(value: StrippedItem | undefined) {
    this.#itemContentSpecial = value;
  }

  get content() {
    return this.#data.content;
  }

  set content(value: Snippet | undefined) {
    this.#data.content = value;
  }

  get openCommand() {
    return this.#data.openCommand;
  }

  set openCommand(value: boolean) {
    this.#data.openCommand = value;
    if (value) this.#commandOpened = true;
  }

  /** Stays true after closing, so the closing animation can play. */
  get commandOpened() {
    return this.#commandOpened;
  }

  get themeEditorOpen() {
    return this.#data.themeEditorOpen;
  }

  set themeEditorOpen(value: boolean) {
    this.#data.themeEditorOpen = value;
  }

  get themeEditorId() {
    return this.#data.themeEditorId;
  }

  set themeEditorId(value: string | null) {
    this.#data.themeEditorId = value;
  }

  get settingsOpen() {
    return this.#data.settingsOpen;
  }

  set settingsOpen(value: boolean) {
    this.#data.settingsOpen = value;
  }

  get settingsTab() {
    return this.#data.settingsTab;
  }

  set settingsTab(value: SettingsTab) {
    this.#data.settingsTab = value;
  }

  get navbarPinned() {
    return this.#data.navbarPinned;
  }

  set navbarPinned(value: boolean) {
    this.#data.navbarPinned = value;
  }

  /** Percentage of the page width. */
  get skinSize() {
    return this.#data.skinSize;
  }

  set skinSize(value: number) {
    this.#data.skinSize = value;
  }

  get skinResizing() {
    return this.#data.skinResizing;
  }

  set skinResizing(value: boolean) {
    this.#data.skinResizing = value;
  }
}

const [getInternalState, setInternalState] = createContext<InternalStateContext>();

function initInternalState() {
  const internalState = new InternalStateContext();
  setInternalState(internalState);
  return internalState;
}

export { getInternalState, initInternalState };
