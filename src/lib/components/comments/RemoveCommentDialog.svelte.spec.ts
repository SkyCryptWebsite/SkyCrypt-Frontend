import { expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { COMMENT_REMOVAL_REASONS } from "#lib/shared/moderation";
import RemoveCommentDialog from "./RemoveCommentDialog.svelte";

it("adds a common reason below the typed note, and not while the removal is saving", async () => {
  const [first, second] = COMMENT_REMOVAL_REASONS;
  const screen = await render(RemoveCommentDialog, { open: true, onRemove: () => new Promise(() => {}) });
  const note = screen.getByLabelText("Note to the author");
  await note.fill("Third time this week.");

  await screen.getByRole("button", { name: first }).click();
  await screen.getByRole("button", { name: first }).click();
  await expect.element(note).toHaveValue(`Third time this week.\n${first}`);

  await screen.getByRole("button", { name: "Remove comment" }).click();
  await screen.getByRole("button", { name: second }).click();
  await expect.element(note).toHaveValue(`Third time this week.\n${first}`);
});
