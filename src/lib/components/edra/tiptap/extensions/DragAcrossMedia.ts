import { Extension } from "@tiptap/core";
import { Plugin, Selection, TextSelection } from "@tiptap/pm/state";

/** Keeps an image or embed in the selection when the drag ends on top of it; ProseMirror stops the selection before it. */
export const DragAcrossMedia = Extension.create({
  name: "dragAcrossMedia",

  // After the table plugin, so dragging across cells with images still selects the cells.
  priority: 50,

  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          createSelectionBetween(_view, $anchor, $head) {
            if ($anchor.pos === $head.pos || $head.parent.inlineContent) return null;
            if (!$head.nodeBefore?.isAtom && !$head.nodeAfter?.isAtom) return null;
            const found = Selection.findFrom($head, $head.pos > $anchor.pos ? 1 : -1, true);
            return found && TextSelection.between($anchor, found.$head);
          }
        }
      })
    ];
  }
});
