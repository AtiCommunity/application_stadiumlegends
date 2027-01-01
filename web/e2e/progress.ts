import type { Page } from "@playwright/test";
import { PROGRESS } from "../test/helpers/progress.ts";

/** Answers about the progress: the server of these tests has no database. */
export const serveProgress = (page: Page, changes: object = {}) =>
  page.route("**/api/progress", (route) => route.fulfill({ json: { ...PROGRESS, ...changes } }));
