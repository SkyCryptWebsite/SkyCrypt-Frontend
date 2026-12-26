import { mount, unmount, type Component } from "svelte";

export class SvelteRenderer {
  readonly props = $state<Record<string, unknown>>({});

  /** The component's exports; null once destroyed. */
  ref: Record<string, unknown> | null;

  readonly element: HTMLElement;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(component: Component<any>, props: Record<string, unknown>) {
    const container = document.createElement("div");
    Object.assign(this.props, props);
    this.ref = mount(component, { target: container, props: this.props });
    this.element = container.firstElementChild as HTMLElement;
  }

  updateProps(props: Record<string, unknown>) {
    Object.assign(this.props, props);
  }

  destroy() {
    if (this.ref) void unmount(this.ref);
    this.ref = null;
  }
}
