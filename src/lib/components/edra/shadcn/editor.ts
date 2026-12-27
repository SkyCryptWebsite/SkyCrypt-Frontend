import type { Content, EditorEvents, EditorOptions } from "@tiptap/core";
import { getDefaultExtensions } from "../extensions";
import { keepBoldShortcut } from "../keep-bold-shortcut";
import { SvelteNodeViewRenderer, useEditor } from "../tiptap";
import { Callout, IFrameExtended, ImageExtended, SlashCommand, VideoExtended } from "../tiptap/extensions";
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
  /** Uploads a picked, pasted or dropped file and resolves to its public URL. Shows its own errors. */
  onFileUpload: (file: File) => Promise<string>;
}

export const createEditor = ({ content, onUpdate, label, onFileUpload }: EdraEditorProps) => {
  async function insertFiles(files: File[], position: number) {
    // The text can change during the upload.
    const follow = ({ transaction }: EditorEvents["transaction"]) => {
      position = transaction.mapping.map(position);
    };
    editor?.on("transaction", follow);
    for (const file of files) {
      try {
        const src = await onFileUpload(file);
        // Uploads are images, videos or audio, and so are the names of these nodes.
        const type = file.type.split("/")[0];
        editor?.commands.insertContentAt(position, { type, attrs: { src } }, { updateSelection: false });
      } catch {
        // onFileUpload already shows the error.
      }
    }
    editor?.off("transaction", follow);
  }

  const editor = useEditor({
    content,
    editorProps: {
      handleDOMEvents: keepBoldShortcut,
      attributes: { "aria-label": label },
      handlePaste: (view, { clipboardData }) => {
        // Office apps add a picture of the text they copy, next to its HTML.
        if (!clipboardData?.files.length || clipboardData.getData("text/html")) return false;
        void insertFiles([...clipboardData.files], view.state.selection.to);
        return true;
      },
      handleDrop: (view, { dataTransfer, clientX, clientY }, _slice, moved) => {
        if (moved || !dataTransfer?.files.length) return false;
        const position = view.posAtCoords({ left: clientX, top: clientY })?.pos ?? view.state.selection.to;
        void insertFiles([...dataTransfer.files], position);
        return true;
      }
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
  return editor;
};
