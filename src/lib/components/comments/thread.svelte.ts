import { settled } from "svelte";
import { SvelteSet } from "svelte/reactivity";
import type { CommentSort, CommentsView, ReactionSummary } from "#lib/shared/comments";
import { getComments } from "#lib/shared/comments.remote";

type List = ReturnType<typeof getComments>;

/** What the reader has open in one post's comments. */
export class CommentThread {
  #view = $state.raw<CommentsView>({ sort: "best", page: 1, moreReplies: {}, expanded: [] });
  /** Comments whose replies the reader hid. */
  hidden = new SvelteSet<string>();

  /** The comment whose line the pointer is on, to light up the whole line. */
  pointedAt = $state("");

  constructor(readonly postId: string) {}

  get list(): List {
    return getComments({ postId: this.postId, ...this.#view });
  }

  get sort() {
    return this.#view.sort;
  }

  set sort(sort: CommentSort) {
    this.#view = { ...this.#view, sort, page: 1, moreReplies: {} };
  }

  async openPage(page: number) {
    this.#view = { ...this.#view, page, moreReplies: {} };
    await settled();
    const heading = document.getElementById("comments-heading");
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView();
  }

  async showMoreReplies({ id, replies }: { id: string; replies: unknown[] }) {
    const { moreReplies } = this.#view;
    this.#view = { ...this.#view, moreReplies: { ...moreReplies, [id]: (moreReplies[id] ?? 0) + 1 } };
    await settled();
    // The button that had the focus is gone or moved down, so continue at the first new reply.
    const added = this.list.current?.comments.find((comment) => comment.id === id)?.replies[replies.length];
    if (added) document.getElementById(`comment-${added.id}`)?.focus({ preventScroll: true });
  }

  async showComment(id: string, place: CommentsView) {
    const kept = place.page === this.#view.page ? this.#view.moreReplies : {};
    this.#view = { ...place, moreReplies: { ...kept, ...place.moreReplies } };
    this.hidden.clear();
    await settled();
    const comment = document.getElementById(`comment-${id}`);
    comment?.focus({ preventScroll: true });
    comment?.scrollIntoView({ block: "center" });
  }

  /** The server leaves out folded replies, so opening those loads them. */
  toggleReplies(comment: { id: string; folded: boolean }) {
    if (comment.folded) this.#view = { ...this.#view, expanded: [...this.#view.expanded, comment.id] };
    else if (!this.hidden.delete(comment.id)) this.hidden.add(comment.id);
  }

  async hideReplies(id: string) {
    this.hidden.add(id);
    await settled();
    document.getElementById(`comment-${id}`)?.scrollIntoView({ block: "nearest" });
  }

  /** Without loading the list again, which would move comments away while someone is reading. */
  setReactions(list: List, id: string, reactions: ReactionSummary[]) {
    const data = list.current;
    if (!data) return;
    const update = <T extends { id: string; reactions: ReactionSummary[] }>(comment: T) =>
      comment.id === id ? { ...comment, reactions } : comment;
    list.set({
      ...data,
      comments: data.comments.map((comment) => ({ ...update(comment), replies: comment.replies.map(update) }))
    });
  }
}
