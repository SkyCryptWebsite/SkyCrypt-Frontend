import { TableHeader as TiptapTableHeader } from "@tiptap/extension-table";
import { Plugin } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import { cellsAt, isColumnSelected, selectColumn } from "./utils";

/** Shows the grip of the column under the pointer, and the add button on the last one. Rows do this in CSS. */
function markColumn(_view: EditorView, event: Event) {
  const cell = (event.target as HTMLElement).closest<HTMLTableCellElement>("td, th");
  const table = cell?.closest("table");
  if (!cell || !table) return false;
  table.querySelectorAll("a.grip-column").forEach((grip, index) => {
    grip.classList.toggle("show-col-grip", index === cell.cellIndex);
  });
  table
    .closest(".tableWrapper")
    ?.classList.toggle("last-column-hover", cell.cellIndex === table.rows[0].cells.length - 1);
  return false;
}

export const TableHeader = TiptapTableHeader.extend({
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
            const cells = cellsAt("row", 0, selection);

            if (cells) {
              cells.forEach((pos, index) => {
                decorations.push(
                  Decoration.widget(pos + 1, () => {
                    const grip = document.createElement("a");

                    grip.className = isColumnSelected(index)(selection) ? "grip-column selected" : "grip-column";
                    grip.setAttribute("role", "button");
                    grip.setAttribute("aria-label", "Select Column");
                    grip.setAttribute("tabindex", "0");
                    grip.addEventListener("mousedown", (event) => {
                      event.preventDefault();
                      event.stopImmediatePropagation();

                      this.editor.view.dispatch(selectColumn(index)(this.editor.state.tr));
                    });

                    return grip;
                  })
                );
              });

              // Add-column "+" button — anchored to the last column of the header row
              decorations.push(
                Decoration.widget(cells[cells.length - 1] + 1, () => {
                  const btn = document.createElement("button");
                  btn.className = "add-column-btn";
                  btn.type = "button";
                  btn.setAttribute("aria-label", "Add Column");
                  btn.setAttribute("title", "Add Column After");
                  btn.textContent = "+";
                  btn.addEventListener("mousedown", (event) => {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    // Select last column, then add after
                    this.editor.view.dispatch(selectColumn(cells.length - 1)(this.editor.state.tr));
                    this.editor.chain().focus().addColumnAfter().run();
                  });

                  return btn;
                })
              );
            }

            return DecorationSet.create(doc, decorations);
          }
        }
      }),
      new Plugin({
        props: {
          handleDOMEvents: {
            mousemove: markColumn,
            focusin: markColumn,
            touchstart: markColumn,
            touchmove: markColumn,
            mouseout: (_view, event) => {
              const table = (event.target as HTMLElement).closest("table");
              if (!table || (event.relatedTarget as HTMLElement | null)?.closest("table") === table) return false;
              table.querySelectorAll("a.grip-column").forEach((grip) => grip.classList.remove("show-col-grip"));
              table.closest(".tableWrapper")?.classList.remove("last-column-hover");
              return false;
            }
          }
        }
      })
    ];
  }
});
