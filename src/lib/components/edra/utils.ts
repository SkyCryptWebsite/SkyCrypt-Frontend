import type { Editor } from "@tiptap/core";
import type { Node } from "@tiptap/pm/model";

export const ISMAC = typeof navigator !== "undefined" && navigator.userAgent.includes("Mac OS X");

export const duplicateContent = (editor: Editor, node: Node) => {
  const { view } = editor;
  const { state } = view;
  const { selection } = state;

  editor
    .chain()
    .insertContentAt(selection.to, node.toJSON(), {
      updateSelection: true
    })
    .focus(selection.to)
    .run();
};

export const quickcolors = [
  { label: "Default", value: "" },
  { label: "Blue", value: "#0E0E99" },
  { label: "Brown", value: "#7D0404" },
  { label: "Green", value: "#077507" },
  { label: "Gray", value: "#636262" },
  { label: "Orange", value: "#A34603" },
  { label: "Pink", value: "#DB0762" },
  { label: "Purple", value: "#83069C" },
  { label: "Red", value: "#B30707" },
  { label: "Yellow", value: "#C4C404" }
];
