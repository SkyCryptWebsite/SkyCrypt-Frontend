import type { Editor } from "@tiptap/core";
import { createContext } from "svelte";

export const [getEditor, setEditor] = createContext<Editor>();
