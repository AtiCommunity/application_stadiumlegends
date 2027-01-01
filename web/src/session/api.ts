/** Talks to the server. Every failure is an ApiError whose code has a text in both languages. */
import type { MessageKey } from "../i18n/index.ts";
import { en } from "../i18n/en.ts";

/** Heard by the one who knows who plays: this player has just been suspended. */
export const SUSPENDED = "stadium:suspended";

export class ApiError extends Error {
  override name = "ApiError";
  readonly code: string;

  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

/** The text that explains a failure. */
export function errorKey(error: unknown): MessageKey {
  const key = `error.${error instanceof ApiError ? error.code : "internal"}`;
  return Object.hasOwn(en, key) ? (key as MessageKey) : "error.internal";
}

export async function call<T>(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      ...(body ? { headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new ApiError("unreachable");
  }
  // A proxy in trouble answers with a page of its own, not with JSON.
  const answer = await response.json().catch(() => null) as { error?: string } | null;
  if (answer?.error === "suspended") window.dispatchEvent(new Event(SUSPENDED));
  if (!response.ok) throw new ApiError(answer?.error ?? "internal");
  return answer as T;
}
