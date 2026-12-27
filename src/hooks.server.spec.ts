import type { RequestEvent } from "@sveltejs/kit";
import type { Handle } from "@sveltejs/kit/hooks";
import { describe, expect, it, vi } from "vitest";
import { handle } from "./hooks.server";

const { getSession, passThrough } = vi.hoisted(() => ({
  getSession: vi.fn(),
  passThrough: (({ event, resolve }) => resolve(event)) as Handle
}));
vi.mock("#lib/server/auth", () => ({ auth: { api: { getSession } } }));
vi.mock("$src/lib/server/db/migrate", () => ({ runMigrations: vi.fn() }));
vi.mock("better-auth/svelte-kit", () => ({ svelteKitHandler: passThrough }));
vi.mock("evlog/better-auth", () => ({ identifyUser: vi.fn() }));
vi.mock("evlog/sveltekit", () => ({ createEvlogHooks: () => ({ handle: passThrough }) }));
// The real one only works inside a request that SvelteKit handles.
vi.mock("@sveltejs/kit/hooks", () => ({
  sequence:
    (...handlers: Handle[]): Handle =>
    ({ event, resolve }) =>
      handlers.reduceRight<typeof resolve>(
        (next, handler) => async (event) => handler({ event, resolve: next }),
        resolve
      )(event)
}));

const admin = "/(protected)/(admin)/admin-dashboard";
const dashboard = "/(protected)/dashboard";

const createEvent = (route: string, isRemoteRequest = false) =>
  ({
    locals: { log: { set: vi.fn(), discard: vi.fn() } },
    route: { id: route },
    request: new Request("http://localhost/"),
    isRemoteRequest,
    tracing: { root: { spanContext: () => ({ traceId: "", spanId: "" }) } }
  }) as unknown as RequestEvent;

async function visit(route: string, role: string | null, isRemoteRequest = false) {
  getSession.mockResolvedValue(role && { user: { id: "user", role }, session: { id: "session" } });
  try {
    const event = createEvent(route, isRemoteRequest);
    return (await handle({ event, resolve: async () => new Response("page") })).status;
  } catch (thrown) {
    if (thrown instanceof Error) throw thrown;
    const { status, location } = thrown as { status: number; location?: string };
    return location ? `${status} ${location}` : status;
  }
}

describe("route guard", () => {
  it.for([
    [dashboard, null, "307 /login"],
    [admin, null, "307 /login"],
    [admin, "user", "307 /dashboard"],
    ["/login", "user", "307 /dashboard"],
    ["/login", null, 200],
    [dashboard, "user", 200],
    [admin, "admin", 200],
    ["/stats/[ign=ign]", null, 200],
    ["/stats/[ign=ign]", "user", 200]
  ] as const)("%s as %s gives %s", async ([route, role, result]) => {
    expect(await visit(route, role)).toBe(result);
  });

  it("answers remote calls with an error, because the client takes a redirect for success", async () => {
    expect(await visit(dashboard, null, true)).toBe(401);
    expect(await visit(admin, "user", true)).toBe(403);
    expect(await visit(admin, "admin", true)).toBe(200);
  });
});

it.for([
  ["text/event-stream", 1],
  ["text/html", 0]
] as const)("writes no log event for live queries: %s", async ([contentType, discarded]) => {
  getSession.mockResolvedValue(null);
  const event = createEvent("/");
  await handle({ event, resolve: async () => new Response("", { headers: { "content-type": contentType } }) });
  expect(event.locals.log.discard).toHaveBeenCalledTimes(discarded);
});
