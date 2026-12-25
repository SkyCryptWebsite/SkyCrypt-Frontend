import type { Post } from "$types";
import { PersistedState } from "runed";
import { createContext } from "svelte";

interface NewsroomNotificationsData {
  seenPostIds: string[];
}

const STORAGE_KEY = "skycryptNewsroomNotifications";
const MAX_SEEN_POST_IDS = 100;

const publishTime = (post: Post) => Date.parse(post.publishedAt ?? "") || 0;

const toPostId = (id: unknown): string | null => {
  if (typeof id === "string") return id.length > 0 ? id : null;
  if (typeof id === "number" && Number.isFinite(id)) return String(id);
  return null;
};

const sanitizeData = (value: unknown): NewsroomNotificationsData => {
  if (!value || typeof value !== "object") return { seenPostIds: [] };

  const data = value as Partial<NewsroomNotificationsData>;
  const seenPostIds = Array.isArray(data.seenPostIds)
    ? data.seenPostIds.map(toPostId).filter((id): id is string => id !== null)
    : [];
  return {
    seenPostIds: seenPostIds.filter((id, index) => seenPostIds.indexOf(id) === index).slice(-MAX_SEEN_POST_IDS)
  };
};

export class NewsroomNotificationsContext {
  #data = new PersistedState<NewsroomNotificationsData>(STORAGE_KEY, { seenPostIds: [] });

  get current() {
    return sanitizeData(this.#data.current);
  }

  set current(value: NewsroomNotificationsData) {
    this.#data.current = sanitizeData(value);
  }

  getUnseenPosts(posts: Post[]) {
    const seen = this.current.seenPostIds;
    return posts.filter((post) => !seen.includes(post.id)).sort((a, b) => publishTime(b) - publishTime(a));
  }

  markPostSeen(post: Pick<Post, "id">) {
    this.markAllSeen([post]);
  }

  markAllSeen(posts: Pick<Post, "id">[]) {
    this.current = { seenPostIds: [...this.current.seenPostIds, ...posts.map((post) => post.id)] };
  }
}

const [getNewsroomNotifications, setNewsroomNotifications] = createContext<NewsroomNotificationsContext>();

function initNewsroomNotifications() {
  const notifications = new NewsroomNotificationsContext();
  setNewsroomNotifications(notifications);
  return notifications;
}

export { getNewsroomNotifications, initNewsroomNotifications };
