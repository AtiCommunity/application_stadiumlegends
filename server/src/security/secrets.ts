import { createHash, randomBytes } from "node:crypto";

export const randomToken = () => randomBytes(32).toString("base64url");

/** What the database keeps of a token: reading it opens nothing. */
export const fingerprint = (token: string) => createHash("sha256").update(token).digest();
