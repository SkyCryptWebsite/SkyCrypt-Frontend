import type { DecorationWithType, Editor, NodeViewProps, NodeViewRenderer } from "@tiptap/core";
import { NodeView } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { Decoration, DecorationSource } from "@tiptap/pm/view";
import type { Component } from "svelte";
import NodeViewFrame from "../components/NodeViewFrame.svelte";
import { SvelteRenderer } from "./SvelteRenderer.svelte.js";

class SvelteNodeView extends NodeView<Component, Editor> {
  declare renderer: SvelteRenderer;

  mount() {
    const props = {
      editor: this.editor,
      node: this.node,
      decorations: this.decorations as DecorationWithType[],
      innerDecorations: this.innerDecorations,
      view: this.view,
      selected: false,
      extension: this.extension,
      HTMLAttributes: this.HTMLAttributes,
      getPos: () => this.getPos(),
      updateAttributes: (attributes = {}) => this.updateAttributes(attributes),
      deleteNode: () => this.deleteNode()
    } satisfies NodeViewProps;

    const onDragStart = this.onDragStart.bind(this);

    this.handleSelectionUpdate = this.handleSelectionUpdate.bind(this);
    this.editor.on("selectionUpdate", this.handleSelectionUpdate);

    this.renderer = new SvelteRenderer(NodeViewFrame, {
      component: this.component,
      onDragStart,
      decorationClasses: this.getDecorationClasses(),
      ...props
    });
  }

  get dom() {
    if (!this.renderer.element.hasAttribute("data-node-view-wrapper")) {
      throw Error("Please use the NodeViewWrapper component for your node view.");
    }

    return this.renderer.element;
  }

  get contentDOM() {
    if (this.node.isLeaf) {
      return null;
    }

    return this.dom.querySelector("[data-node-view-content]") as HTMLElement | null;
  }

  handleSelectionUpdate() {
    const { from, to } = this.editor.state.selection;
    const pos = this.getPos();

    if (typeof pos !== "number") {
      return;
    }

    if (from <= pos && to >= pos + this.node.nodeSize) {
      if (this.renderer.props.selected) {
        return;
      }

      this.selectNode();
    } else {
      if (!this.renderer.props.selected) {
        return;
      }

      this.deselectNode();
    }
  }

  update(node: ProseMirrorNode, decorations: readonly Decoration[], innerDecorations: DecorationSource): boolean {
    if (node.type !== this.node.type) {
      return false;
    }

    if (node === this.node && this.decorations === decorations && this.innerDecorations === innerDecorations) {
      return true;
    }

    this.node = node;
    this.decorations = decorations;
    this.innerDecorations = innerDecorations;

    this.renderer.updateProps({
      decorationClasses: this.getDecorationClasses(),
      node,
      decorations,
      innerDecorations
    });

    return true;
  }

  selectNode() {
    this.renderer.updateProps({
      selected: true
    });
    this.renderer.element.classList.add("ProseMirror-selectednode");
  }

  deselectNode() {
    this.renderer.updateProps({
      selected: false
    });
    this.renderer.element.classList.remove("ProseMirror-selectednode");
  }

  getDecorationClasses() {
    return (
      this.decorations
        // @ts-expect-error - FlatMap signature attributes might be class strings not typed in core
        .flatMap((item) => item.type.attrs.class)
        .join(" ")
    );
  }

  destroy() {
    this.renderer.destroy();
    this.editor.off("selectionUpdate", this.handleSelectionUpdate);
  }
}

export function SvelteNodeViewRenderer(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: Component<any>
): NodeViewRenderer {
  return (props) => new SvelteNodeView(component, props);
}
