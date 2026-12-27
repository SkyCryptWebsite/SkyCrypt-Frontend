import { Tiptap } from "../tiptap";
import Toolbar from "./components/Toolbar.svelte";
import DragHandle from "./drag-handle.svelte";
import Editor from "./editor.svelte";
export { createEditor } from "./editor";
import BubbleMenu from "./components/menu/BubbleMenu.svelte";

const Edra = Object.assign(Tiptap, {
  Content: Editor,
  Toolbar,
  BubbleMenu,
  DragHandle
});
export { Edra };
