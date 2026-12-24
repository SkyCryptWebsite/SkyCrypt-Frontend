/** One tab stop for a whole toolbar; arrow keys, Home and End move between its buttons. */
export function toolbarFocus(toolbar: HTMLElement) {
  const buttons = () => [...toolbar.querySelectorAll<HTMLElement>("button")];
  const select = (active: Element | null) => {
    for (const button of buttons()) button.tabIndex = button === active ? 0 : -1;
  };

  const onfocusin = (event: FocusEvent) => select((event.target as HTMLElement).closest("button"));
  const onkeydown = (event: KeyboardEvent) => {
    const items = buttons();
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (index < 0) return;
    const last = items.length - 1;
    const targets: Record<string, number> = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    items[targets[event.key]].focus();
  };

  select(buttons()[0]);
  toolbar.addEventListener("focusin", onfocusin);
  toolbar.addEventListener("keydown", onkeydown);
  return () => {
    toolbar.removeEventListener("focusin", onfocusin);
    toolbar.removeEventListener("keydown", onkeydown);
  };
}
