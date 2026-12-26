import { TableCell as TiptapTableCell } from "@tiptap/extension-table";
import { Plugin } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { cellsAt, isRowSelected, selectRow } from "./utils";

export const TableCell = TiptapTableCell.extend({
  addAttributes() {
    return { ...this.parent?.(), style: { default: null } };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          decorations: (state) => {
            const { doc, selection } = state;
            const decorations: Decoration[] = [];
            const cells = cellsAt("column", 0, selection);

            if (cells) {
              // Row grips (left edge) — appear for first column cells
              cells.forEach((pos, index) => {
                decorations.push(
                  Decoration.widget(pos + 1, () => {
                    const grip = document.createElement("a");

                    grip.className = isRowSelected(index)(selection) ? "grip-row selected" : "grip-row";
                    grip.setAttribute("role", "button");
                    grip.setAttribute("aria-label", "Select Row");
                    grip.setAttribute("tabindex", "0");
                    grip.addEventListener("mousedown", (event) => {
                      event.preventDefault();
                      event.stopImmediatePropagation();

                      this.editor.view.dispatch(selectRow(index)(this.editor.state.tr));
                    });

                    return grip;
                  })
                );
              });

              // Add-row "+" button — anchored to the last row (first column)
              decorations.push(
                Decoration.widget(cells[cells.length - 1] + 1, () => {
                  const btn = document.createElement("button");
                  btn.className = "add-row-btn";
                  btn.type = "button";
                  btn.setAttribute("aria-label", "Add Row");
                  btn.setAttribute("title", "Add Row After");
                  btn.textContent = "+";
                  btn.addEventListener("mousedown", (event) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    // Select last row, then add after
                    this.editor.view.dispatch(selectRow(cells.length - 1)(this.editor.state.tr));
                    this.editor.chain().focus().addRowAfter().run();
                  });
                  return btn;
                })
              );
            }

            return DecorationSet.create(doc, decorations);
          }
        }
      })
    ];
  }
});
