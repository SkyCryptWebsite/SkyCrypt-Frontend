/** Bold in an editor, but also the sidebar's toggle, which listens on the window. */
export const keepBoldShortcut = {
  keydown: (_view: unknown, event: KeyboardEvent) => {
    if (event.key.toLowerCase() === "b" && (event.metaKey || event.ctrlKey)) event.stopPropagation();
  }
};
