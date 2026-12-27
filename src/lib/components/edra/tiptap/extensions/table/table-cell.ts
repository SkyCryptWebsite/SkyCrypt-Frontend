import { TableCell as TiptapTableCell } from "@tiptap/extension-table";
import { Plugin } from "@tiptap/pm/state";
import { type Decoration, DecorationSet } from "@tiptap/pm/view";
import { cellsAt, isRowSelected, selectRow, tableButton } from "./utils";

export const TableCell = TiptapTableCell.extend({
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          decorations: (state) => {
            const { doc, selection } = state;
            const decorations: Decoration[] = [];
            const cells = cellsAt("column", 0, selection);

            if (cells) {
              cells.forEach((position, index) => {
                const selected = isRowSelected(index)(selection);
                decorations.push(
                  tableButton(position, {
                    key: `row-${index}-${selected}`,
                    class: selected ? "grip-row selected" : "grip-row",
                    label: "Select Row",
                    onclick: () => {
                      this.editor.view.dispatch(selectRow(index)(this.editor.state.tr));
                      this.editor.view.focus();
                    }
                  })
                );
              });

              decorations.push(
                tableButton(cells[cells.length - 1], {
                  key: `add-row-${cells.length}`,
                  class: "add-row-btn",
                  label: "Add Row",
                  title: "Add Row After",
                  text: "+",
                  onclick: () => {
                    this.editor.view.dispatch(selectRow(cells.length - 1)(this.editor.state.tr));
                    this.editor.chain().focus().addRowAfter().run();
                  }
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
