import { createRawSnippet, type ComponentProps } from "svelte";
import { toast } from "svelte-sonner";
import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import ReviewSheet from "./review-sheet.svelte";

vi.mock("$app/navigation", () => ({ afterNavigate: vi.fn() }));

const request = (id: string) => ({
  id,
  status: "pending" as const,
  createdAt: new Date(),
  reviewedAt: null,
  reviewerName: null,
  reviewNote: null,
  reviewBlock: null
});

/** The parts of a remote form the panel uses, with a save that takes until `saved` settles. */
function slowForm(saved: Promise<boolean>) {
  const field = { as: (type: string) => ({ type }), value: () => "", set: () => {}, issues: () => undefined };
  return {
    pending: 0,
    fields: { id: field, note: field, decision: field, issues: () => undefined },
    enhance: (callback: (form: object) => unknown) => ({
      onsubmit: (event: SubmitEvent) => {
        event.preventDefault();
        void callback({ submit: () => ({ updates: () => saved }) });
      }
    })
  } as unknown as ReturnType<ComponentProps<typeof ReviewSheet>["form"]>;
}

it("goes to the next request after a decision, but not when the panel was closed meanwhile", async () => {
  const success = vi.spyOn(toast, "success");
  for (const closed of [false, true]) {
    success.mockClear();
    const { promise: saved, resolve: save } = Promise.withResolvers<boolean>();
    const onSelect = vi.fn();
    const screen = await render(ReviewSheet, {
      id: "first",
      request: request("first"),
      title: "Project",
      rows: [request("first"), request("second")],
      form: () => slowForm(saved),
      updates: [],
      reasons: [],
      onSelect,
      refresh: () => {},
      children: createRawSnippet(() => ({ render: () => "<p>Details</p>" }))
    });
    await screen.getByRole("button", { name: "Approve" }).click();
    if (closed) await screen.rerender({ id: "", request: null });
    save(true);
    await expect.poll(() => success.mock.calls.length).toBe(1);
    expect(onSelect.mock.calls).toEqual(closed ? [] : [["second", { replace: true }]]);
    await screen.unmount();
    // The form ignores a second decision right after the first.
    await new Promise((resolve) => setTimeout(resolve, 700));
  }
});
