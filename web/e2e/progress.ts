import type { Page } from "@playwright/test";
import { MATCH } from "../test/helpers/match.ts";
import { PROGRESS, SHOP } from "../test/helpers/progress.ts";

/** Answers about the progress: the server of these tests has no database. */
export const serveProgress = (page: Page, changes: object = {}) =>
  Promise.all([
    page.route("**/api/progress", (route) => route.fulfill({ json: { ...PROGRESS, ...changes } })),
    page.route("**/api/shop", (route) => route.fulfill({ json: SHOP })),
    page.route("**/api/matches/*", (route) => route.fulfill({ json: { ...MATCH, nextAt: null } })),
  ]);
