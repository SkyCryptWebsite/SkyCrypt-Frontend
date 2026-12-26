import Image from "@tiptap/extension-image";
import { mediaAttributes } from "../media-attributes";

/** Base image node; the editor adds its Svelte node view in `shadcn/editor.ts`. */
export const ImageExtended = Image.extend({
  addAttributes: () => mediaAttributes
});
