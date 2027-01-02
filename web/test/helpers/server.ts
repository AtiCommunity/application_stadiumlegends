import { vi } from "vitest";
import type { Me } from "../../../server/src/api.ts";
import { FEATURES, type Look } from "../../../server/src/look.ts";
import { card } from "./clubs.ts";
import { PROGRESS, SHOP } from "./progress.ts";

export const LOOK = Object.fromEntries(FEATURES.map((feature) => [feature, 0])) as Look;
export const VISITOR: Me = { player: null, account: "none" };
export const ZOE: Me = { player: { nickname: "Zoé", position: "forward", look: LOOK, nationality: "FR", number: 9, passingStyle: "mixed", tacklingStyle: "normal", outfit: {}, club: card("nap") }, account: "guest" };

type Answer = { status: number; body?: unknown } | "unreachable";

/** Replaces the network. Each address gives its answers in order, the last one again and again. */
export function serve(routes: Record<string, Answer | Answer[]>) {
  const all: Record<string, Answer | Answer[]> = {
    "GET /api/progress": { status: 200, body: PROGRESS }, "GET /api/shop": { status: 200, body: SHOP }, ...routes,
  };
  const waiting = new Map(Object.entries(all).map(([route, answers]) => [route, [answers].flat()]));
  const calls: { route: string; body: unknown }[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const route = `${init.method ?? "GET"} ${url}`;
    calls.push({ route, body: init.body ? JSON.parse(init.body as string) : undefined });
    const answers = waiting.get(route);
    if (!answers) throw new Error(`unexpected request: ${route}`);
    const answer = answers.length > 1 ? answers.shift()! : answers[0]!;
    if (answer === "unreachable") throw new TypeError("network");
    return new Response(answer.body === undefined ? null : JSON.stringify(answer.body), { status: answer.status });
  });
  return { calls, sent: (route: string) => calls.filter((call) => call.route === route).map((call) => call.body) };
}
