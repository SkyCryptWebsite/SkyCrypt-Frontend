import { getSchema } from "@tiptap/core";
import { Node } from "@tiptap/pm/model";
import { EditorState } from "@tiptap/pm/state";
import { describe, it } from "vitest";
import { getContentExtensions } from "../../../extensions";
import { moveColumnLeft, moveRowDown, moveRowUp, selectColumn, selectRow } from "./utils";

const schema = getSchema(getContentExtensions());

/** A table with a header row and cells of different lengths. */
function createState() {
  const rows = [
    ["Name", "Level", "Notes"],
    ["a", "bb", "ccc"],
    ["much longer text", "x", "yy"]
  ];
  const doc = Node.fromJSON(schema, {
    type: "doc",
    content: [
      {
        type: "table",
        content: rows.map((row, index) => ({
          type: "tableRow",
          content: row.map((text) => ({
            type: index === 0 ? "tableHeader" : "tableCell",
            content: [{ type: "paragraph", content: [{ type: "text", text }] }]
          }))
        }))
      }
    ]
  });
  return EditorState.create({ doc });
}

function cells(state: EditorState) {
  const rows: string[][] = [];
  state.doc.descendants((node) => {
    if (node.type.name === "tableRow") rows.push([]);
    if (node.type.name === "tableHeader") rows.at(-1)?.push(`#${node.textContent}`);
    if (node.type.name === "tableCell") rows.at(-1)?.push(node.textContent);
  });
  return rows;
}

describe("moving rows and columns", () => {
  it("keeps every cell when the rows differ in length", ({ expect }) => {
    let state = createState();
    state = state.apply(selectRow(2)(state.tr));
    expect(moveRowUp(state, (tr) => (state = state.apply(tr)))).toBe(true);
    expect(cells(state)).toEqual([
      ["#Name", "#Level", "#Notes"],
      ["much longer text", "x", "yy"],
      ["a", "bb", "ccc"]
    ]);

    // The moved row stays selected, so it can be moved back.
    expect(moveRowDown(state, (tr) => (state = state.apply(tr)))).toBe(true);
    expect(cells(state)).toEqual(cells(createState()));
  });

  it("keeps the header in the first row", ({ expect }) => {
    let state = createState();
    state = state.apply(selectRow(1)(state.tr));
    moveRowUp(state, (tr) => (state = state.apply(tr)));
    expect(cells(state).slice(0, 2)).toEqual([
      ["#a", "#bb", "#ccc"],
      ["Name", "Level", "Notes"]
    ]);
  });

  it("does nothing at the edge of the table", ({ expect }) => {
    let state = createState();
    state = state.apply(selectRow(2)(state.tr));
    expect(moveRowDown(state)).toBe(false);
    state = state.apply(selectColumn(0)(state.tr));
    expect(moveColumnLeft(state)).toBe(false);
  });
});
