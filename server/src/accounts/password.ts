import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

const MIN = 10;
const MAX = 128;

// One of the settings recommended by OWASP: 64 MB and about a tenth of a second per try.
const COST = { N: 65_536, r: 8, p: 2 };
const KEY_BYTES = 32;

const derive = (password: string, salt: Buffer, options: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) => {
    // The same letter can be typed as one or two characters, depending on the keyboard.
    scrypt(password.normalize("NFC"), salt, KEY_BYTES, { ...options, maxmem: 256 * 1024 * 1024 },
      (error, key) => (error ? reject(error) : resolve(key)));
  });

export const passwordFits = (password: string) => {
  const length = [...password].length;
  return length >= MIN && length <= MAX;
};

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, COST);
  return ["scrypt", COST.N, COST.r, COST.p, salt.toString("base64url"), key.toString("base64url")].join("$");
}

// Compared against when there is no account: the answer takes as long, and is always no.
const nobody = hashPassword(randomBytes(32).toString("base64url"));

export async function verifyPassword(password: string, hash: string | null): Promise<boolean> {
  const [, N, r, p, salt, key] = (hash ?? await nobody).split("$");
  const derived = await derive(password, Buffer.from(salt!, "base64url"), { N: Number(N), r: Number(r), p: Number(p) });
  return timingSafeEqual(derived, Buffer.from(key!, "base64url")) && hash !== null;
}
