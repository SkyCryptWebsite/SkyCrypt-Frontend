import type { Command, Selection, Transaction } from "@tiptap/pm/state";
import {
  CellSelection,
  findTable,
  moveTableColumn,
  moveTableRow,
  type Rect,
  selectedRect,
  TableMap
} from "@tiptap/pm/tables";
import { Decoration } from "@tiptap/pm/view";

type Axis = "column" | "row";

const isRectSelected = (rect: Rect) => (selection: CellSelection) => {
  const map = TableMap.get(selection.$anchorCell.node(-1));
  const start = selection.$anchorCell.start(-1);
  const cells = map.cellsInRect(rect);
  const selectedCells = map.cellsInRect(
    map.rectBetween(selection.$anchorCell.pos - start, selection.$headCell.pos - start)
  );

  for (let i = 0, count = cells.length; i < count; i += 1) {
    if (selectedCells.indexOf(cells[i]) === -1) {
      return false;
    }
  }

  return true;
};

const isCellSelection = (selection: Selection): selection is CellSelection => selection instanceof CellSelection;

export const isColumnSelected = (columnIndex: number) => (selection: Selection) => {
  if (isCellSelection(selection)) {
    const map = TableMap.get(selection.$anchorCell.node(-1));

    return isRectSelected({
      left: columnIndex,
      right: columnIndex + 1,
      top: 0,
      bottom: map.height
    })(selection);
  }

  return false;
};

export const isRowSelected = (rowIndex: number) => (selection: Selection) => {
  if (isCellSelection(selection)) {
    const map = TableMap.get(selection.$anchorCell.node(-1));

    return isRectSelected({
      left: 0,
      right: map.width,
      top: rowIndex,
      bottom: rowIndex + 1
    })(selection);
  }

  return false;
};

/** Document positions of the cells in one row or column of the table around the selection. */
export function cellsAt(axis: Axis, index: number, selection: Selection) {
  const table = findTable(selection.$from);
  if (!table) return null;
  const map = TableMap.get(table.node);
  const rect =
    axis === "row"
      ? { left: 0, right: map.width, top: index, bottom: index + 1 }
      : { left: index, right: index + 1, top: 0, bottom: map.height };
  return map.cellsInRect(rect).map((pos) => pos + table.start);
}

const select = (axis: Axis) => (index: number) => (tr: Transaction) => {
  const cells = cellsAt(axis, index, tr.selection);
  return cells?.length ? tr.setSelection(CellSelection.create(tr.doc, cells.at(-1)!, cells[0])) : tr;
};

export const selectColumn = select("column");
export const selectRow = select("row");

export const isColumnGripSelected = (selection: Selection) =>
  isCellSelection(selection) && selection.isColSelection() && !selection.isRowSelection();
export const isRowGripSelected = (selection: Selection) =>
  isCellSelection(selection) && selection.isRowSelection() && !selection.isColSelection();

const move =
  (axis: Axis, offset: 1 | -1): Command =>
  (state, dispatch) => {
    if (!isCellSelection(state.selection)) return false;
    const { map, top, left } = selectedRect(state);
    const from = axis === "row" ? top : left;
    const to = from + offset;
    // The library throws on an index outside the table.
    if (to < 0 || to >= (axis === "row" ? map.height : map.width)) return false;
    return (axis === "row" ? moveTableRow : moveTableColumn)({ from, to })(state, dispatch);
  };

export const moveColumnLeft = move("column", -1);
export const moveColumnRight = move("column", 1);
export const moveRowUp = move("row", -1);
export const moveRowDown = move("row", 1);

interface TableButton {
  /** ProseMirror keeps the button, and its focus, for as long as this stays the same. */
  key: string;
  class: string;
  label: string;
  title?: string;
  text?: string;
  onclick: () => void;
}

/** A button inside the table cell at `position`. */
export const tableButton = (position: number, { key, class: className, label, title, text, onclick }: TableButton) =>
  Decoration.widget(
    position + 1,
    () => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = className;
      button.ariaLabel = label;
      button.title = title ?? "";
      button.textContent = text ?? "";
      // Keeps the selection in the editor.
      button.addEventListener("mousedown", (event) => event.preventDefault());
      button.addEventListener("click", onclick);
      return button;
    },
    // Otherwise Enter and Space on the button also type in the document.
    { key, stopEvent: (event) => event.type.startsWith("key") }
  );
