import { Node } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { mediaAttributes } from "../media-attributes";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    iframe: {
      setIframe: (options: { src: string }) => ReturnType;
    };
  }
}

/** What embeds may do, in the editor and in published posts. */
export const EMBED_SANDBOX = "allow-scripts allow-same-origin allow-popups allow-presentation";

/** A `javascript:` address would run with the session of whoever edits the post. */
export const isHttps = (src: unknown): src is string => typeof src === "string" && /^https:\/\//i.test(src);

/** Base iframe node; the editor adds its Svelte node view in `shadcn/editor.ts`. */
export const IFrameExtended = Node.create({
  name: "iframe",

  group: "block",

  atom: true,

  addAttributes: () => mediaAttributes,

  parseHTML() {
    return [{ tag: "iframe", getAttrs: (element) => isHttps(element.getAttribute("src")) && null }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", { class: "iframe-wrapper" }, ["iframe", HTMLAttributes]];
  },

  addCommands() {
    return {
      setIframe:
        (options) =>
        ({ tr, dispatch }) => {
          const { selection } = tr;
          const node = this.type.create(options);

          if (dispatch) {
            tr.replaceRangeWith(selection.from, selection.to, node);
          }

          return true;
        }
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("iframePasteHandler"),
        props: {
          handlePaste: (view, event) => {
            const text = event.clipboardData?.getData("text/plain");
            if (!text?.includes("<iframe") || !text.includes("</iframe>")) return false;

            const iframe = new DOMParser().parseFromString(text, "text/html").querySelector("iframe");
            const src = iframe?.getAttribute("src");
            if (!iframe || !isHttps(src)) return false;

            const { tr, selection } = view.state;
            const node = this.type.create({
              src,
              width: iframe.getAttribute("width") || "100%",
              height: iframe.getAttribute("height") || null,
              title: iframe.getAttribute("title") || null,
              alt: iframe.getAttribute("alt") || null,
              align: iframe.getAttribute("align") || "left"
            });
            view.dispatch(tr.replaceRangeWith(selection.from, selection.to, node));
            return true;
          }
        }
      })
    ];
  }
});
