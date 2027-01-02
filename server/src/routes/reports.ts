import type { FastifyInstance } from "fastify";
import type { NewReport, ReportReason } from "../api.ts";
import type { Deps } from "../app.ts";
import { addReport } from "../moderation/reports.ts";
import type { SessionCookie } from "../security/guard.ts";

const reason = { type: "string", enum: ["offensive", "real", "pretends"] satisfies ReportReason[] };
const id = { type: "integer", minimum: 1, maximum: Number.MAX_SAFE_INTEGER };
const about = (kind: NewReport["kind"], target: Record<string, object>) => ({
  type: "object",
  additionalProperties: false,
  required: ["kind", "reason", ...Object.keys(target)],
  properties: { kind: { type: "string", const: kind }, reason, ...target },
});
const body = {
  oneOf: [
    about("player", { name: { type: "string", maxLength: 200 } }),
    about("club", { id }),
    about("message", { id }),
    about("letter", { id }),
  ],
};

export function reportRoutes(app: FastifyInstance, { pool, now }: Deps, session: SessionCookie): void {
  app.post<{ Body: NewReport }>(
    "/api/reports", { preHandler: session.require, schema: { body }, config: { rateLimit: { max: 30, timeWindow: "1 minute" } } },
    async ({ accountId, body: report }, reply) =>
      await addReport(pool, accountId!, report, now()) ? reply.code(204).send() : reply.code(404).send({ error: "not_found" }));
}
