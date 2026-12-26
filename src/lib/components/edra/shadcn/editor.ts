import type { Content, EditorOptions } from "@tiptap/core";
import { getDefaultExtensions } from "../extensions";
import { keepBoldShortcut } from "../keep-bold-shortcut";
import {
  Callout,
  IFrameExtended,
  ImageExtended,
  SlashCommand,
  SvelteNodeViewRenderer,
  useEditor,
  VideoExtended
} from "../tiptap";
import { MediaPlaceholder } from "../tiptap/extensions/MediaPlaceHolder";
import CalloutComp from "./components/Callout.svelte";
import IFrameComp from "./components/IFrame.svelte";
import ImageExtendedComp from "./components/ImageExtended.svelte";
import MediaPlaceholderComp from "./components/MediaPlaceHolder.svelte";
import SlashCommandComp from "./components/SlashCommand.svelte";
import VideoExtendedComp from "./components/VideoExtended.svelte";

export interface EdraEditorProps {
  /** Initial document, usually stored `editor.getJSON()` output. */
  content: Content;
  /** Receives `{ editor, transaction }`; read the document with `editor.getJSON()`. */
  onUpdate: EditorOptions["onUpdate"];
  label: string;
  /** Uploads a file picked for a media placeholder and resolves to its public URL. */
  onFileUpload: (file: File) => Promise<string>;
}

export const createEditor = ({ content, onUpdate, label, onFileUpload }: EdraEditorProps) =>
  useEditor({
    content,
    editorProps: {
      handleDOMEvents: keepBoldShortcut,
      attributes: { "aria-label": label }
    },
    extensions: [
      ...getDefaultExtensions(),
      MediaPlaceholder.configure({ onUpload: onFileUpload }).extend({
        addNodeView: () => SvelteNodeViewRenderer(MediaPlaceholderComp)
      }),
      ImageExtended.extend({ addNodeView: () => SvelteNodeViewRenderer(ImageExtendedComp) }),
      VideoExtended.extend({ addNodeView: () => SvelteNodeViewRenderer(VideoExtendedComp) }),
      IFrameExtended.extend({ addNodeView: () => SvelteNodeViewRenderer(IFrameComp) }),
      Callout.extend({ addNodeView: () => SvelteNodeViewRenderer(CalloutComp) }),
      SlashCommand(SlashCommandComp)
    ],
    onUpdate
  });
