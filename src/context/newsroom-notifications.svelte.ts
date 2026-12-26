import type { Post } from "$types";
import { PersistedState } from "runed";
import { createContext } from "svelte";

const STORAGE_KEY = "skycryptNewsroomNotifications";
const MAX_SEEN_POST_IDS = 100;

export class NewsroomNotificationsContext {
  #data = new PersistedState<{ seenPostIds: string[] }>(STORAGE_KEY, { seenPostIds: [] });

  get seenPostIds(): string[] {
    const ids = this.#data.current?.seenPostIds;
    return Array.isArray(ids) ? ids : [];
  }

  getUnseenPosts(posts: Post[]) {
    const seen = this.seenPostIds;
    return posts.filter((post) => !seen.includes(post.id));
  }

  markPostSeen(post: Pick<Post, "id">) {
    this.markAllSeen([post]);
  }

  markAllSeen(posts: Pick<Post, "id">[]) {
    const ids = [...this.seenPostIds, ...posts.map((post) => post.id)];
    this.#data.current = { seenPostIds: ids.filter((id, i) => ids.indexOf(id) === i).slice(-MAX_SEEN_POST_IDS) };
  }
}

const [getNewsroomNotifications, setNewsroomNotifications] = createContext<NewsroomNotificationsContext>();

const initNewsroomNotifications = () => setNewsroomNotifications(new NewsroomNotificationsContext());

export { getNewsroomNotifications, initNewsroomNotifications };
