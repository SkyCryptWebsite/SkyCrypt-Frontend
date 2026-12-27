import Lightbulb from "@lucide/svelte/icons/lightbulb";
import Minus from "@lucide/svelte/icons/minus";
import Quote from "@lucide/svelte/icons/quote";
import { Extension } from "@tiptap/core";
import { EditorState, PluginKey } from "@tiptap/pm/state";
import Suggestion, { type SuggestionKeyDownProps, type SuggestionProps } from "@tiptap/suggestion";
import type { Component } from "svelte";
import { SvelteRenderer } from "../..";
import { commands, type EdraCommand } from "../../../commands";
import type { Editor } from "../../../tiptap";

interface Group {
  name: string;
  title: string;
  actions: EdraCommand[];
}

const GROUPS: Group[] = [
  {
    name: "format",
    title: "Format",
    actions: [
      ...commands.headings,
      {
        icon: Quote,
        name: "blockquote",
        tooltip: "Blockquote",
        onClick: (editor: Editor) => {
          editor.chain().focus().setBlockquote().run();
        }
      },
      ...commands.lists
    ]
  },
  {
    name: "insert",
    title: "Insert",
    actions: [
      ...commands.media,
      ...commands.table,
      {
        icon: Minus,
        name: "horizontalRule",
        tooltip: "Horizontal Rule",
        onClick: (editor: Editor) => {
          editor.chain().focus().setHorizontalRule().run();
        }
      },
      {
        icon: Lightbulb,
        name: "callOut",
        tooltip: "Callout",
        onClick: (editor: Editor) => {
          editor.chain().focus().setCallout().run();
        }
      }
    ]
  }
];

const extensionName = "slashCommand";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default (menuList: Component<any, any, "">): Extension =>
  Extension.create({
    name: extensionName,

    priority: 200,

    addProseMirrorPlugins() {
      return [
        Suggestion({
          editor: this.editor,
          char: "/",
          allowSpaces: true,
          pluginKey: new PluginKey(extensionName),
          placement: "bottom-start",
          offset: { mainAxis: 8, crossAxis: 16 },
          floatingUi: { strategy: "fixed" },
          allow: ({ state, range }: { state: EditorState; range: { from: number; to: number } }) => {
            const $from = state.doc.resolve(range.from);
            const afterContent = $from.parent.textContent?.substring($from.parent.textContent?.indexOf("/"));
            const isValidAfterContent = !afterContent?.endsWith("  ");

            return isValidAfterContent;
          },
          command: ({ editor, range, props }) => {
            editor.chain().focus().deleteRange(range).run();
            props.onClick?.(editor);
          },
          items: ({ query }: { query: string }) => {
            const queryNormalized = query.toLowerCase().trim();

            return GROUPS.map((group) => ({
              ...group,
              commands: group.actions.filter((item) => item.tooltip!.toLowerCase().trim().includes(queryNormalized))
            })).filter((group) => group.commands.length > 0);
          },
          render: () => {
            let component: SvelteRenderer;
            let unmount: () => void;

            return {
              onStart: (props: SuggestionProps) => {
                component = new SvelteRenderer(menuList, { ...props });
                const { element } = component;
                // The top layer keeps the menu above portaled overlays; browsers without popovers use its z-index.
                element.popover = "manual";
                unmount = props.mount(element);
                // `mount` sets max-content, which would override the menu's own width.
                element.style.width = "";
                element.showPopover?.();
              },

              onUpdate: (props: SuggestionProps) => component.updateProps({ ...props }),

              onKeyDown: ({ event }: SuggestionKeyDownProps) =>
                (component.ref?.handleKeyDown as ((event: KeyboardEvent) => boolean) | undefined)?.(event) ?? false,

              onExit: () => {
                unmount();
                component.destroy();
              }
            };
          }
        })
      ];
    }
  });
