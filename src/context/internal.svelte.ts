import type { Snippet } from "svelte";
import { createContext } from "svelte";
import { SettingsTab } from "#lib/components/header/types";
import { sections } from "#lib/sections/constants";
import type { SectionName } from "#lib/sections/types";
import type { StrippedItem } from "#lib/shared/api/orval-generated";

export class InternalStateContext {
  tabValue = $state<SectionName>(sections[0].name);
  showItem = $state(false);
  content = $state.raw<Snippet>();
  // Raw: items are only ever replaced, and deep state would proxy every item inside a backpack.
  itemContent = $state.raw<StrippedItem>();
  itemContentSpecial = $state.raw<StrippedItem>();
  themeEditorOpen = $state(false);
  themeEditorId = $state<string | null>(null);
  settingsOpen = $state(false);
  settingsTab = $state<SettingsTab>(SettingsTab.Packs);
  navbarPinned = $state(false);
  skinResizing = $state(false);
  toastsOnTop = $state(false);
  #openCommand = $state(false);
  #commandOpened = $state(false);

  get openCommand() {
    return this.#openCommand;
  }

  set openCommand(value: boolean) {
    this.#openCommand = value;
    if (value) this.#commandOpened = true;
  }

  /** Stays true after closing, so the closing animation can play. */
  get commandOpened() {
    return this.#commandOpened;
  }
}

const [getInternalState, setInternalState] = createContext<InternalStateContext>();

const initInternalState = () => setInternalState(new InternalStateContext());

export { getInternalState, initInternalState };
