import { TableHeader as TiptapTableHeader } from "@tiptap/extension-table";
import { Plugin } from "@tiptap/pm/state";
import { type Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import { cellsAt, isColumnSelected, selectColumn, tableButton } from "./utils";

/** Shows the grip of the column under the pointer, and the add button on the last one. Rows do this in CSS. */
function markColumn(_view: EditorView, event: Event) {
  const cell = (event.target as HTMLElement).closest<HTMLTableCellElement>("td, th");
  const table = cell?.closest("table");
  if (!cell || !table) return false;
  table.querySelectorAll(".grip-column").forEach((grip, index) => {
    grip.classList.toggle("show-col-grip", index === cell.cellIndex);
  });
  table
    .closest(".tableWrapper")
    ?.classList.toggle("last-column-hover", cell.cellIndex === table.rows[0].cells.length - 1);
  return false;
}

export const TableHeader = TiptapTableHeader.extend({
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          decorations: (state) => {
            const { doc, selection } = state;
            const decorations: Decoration[] = [];
            const cells = cellsAt("row", 0, selection);

            if (cells) {
              cells.forEach((position, index) => {
                const selected = isColumnSelected(index)(selection);
                decorations.push(
                  tableButton(position, {
                    key: `column-${index}-${selected}`,
                    class: selected ? "grip-column selected" : "grip-column",
                    label: "Select Column",
                    onclick: () => {
                      this.editor.view.dispatch(selectColumn(index)(this.editor.state.tr));
                      this.editor.view.focus();
                    }
                  })
                );
              });

              decorations.push(
                tableButton(cells[cells.length - 1], {
                  key: `add-column-${cells.length}`,
                  class: "add-column-btn",
                  label: "Add Column",
                  title: "Add Column After",
                  text: "+",
                  onclick: () => {
                    this.editor.view.dispatch(selectColumn(cells.length - 1)(this.editor.state.tr));
                    this.editor.chain().focus().addColumnAfter().run();
                  }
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
              table.querySelectorAll(".grip-column").forEach((grip) => grip.classList.remove("show-col-grip"));
              table.closest(".tableWrapper")?.classList.remove("last-column-hover");
              return false;
            }
          }
        }
      })
    ];
  }
});
