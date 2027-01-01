/** Who runs this server, for the legal notice and the privacy page. Open to all. */
import type { FastifyInstance } from "fastify";
import type { LegalDetails } from "../api.ts";
import type { Deps } from "../app.ts";

/** Where anyone can read the code of the game, as its license (AGPL) requires. */
const SOURCE = "https://github.com/AtiCommunity/application_stadiumlegends";

export function legalRoutes(app: FastifyInstance, { config }: Deps): void {
  const details: LegalDetails = { ...config.legal, source: SOURCE };
  app.get("/api/legal", () => details);
}
