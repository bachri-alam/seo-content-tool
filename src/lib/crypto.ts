import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

/**
 * Encryption for the API keys people store in their account.
 *
 * The key is derived from APP_SECRET, which can be any long random string, so
 * whoever deploys this does not have to produce exactly 32 bytes of base64.
 */

const SALT = "seo-content-intelligence.secrets.v1";
let cachedKey: Buffer | null = null;

export class MissingAppSecretError extends Error {
  constructor() {
    super(
      "APP_SECRET is not set. Generate a long random string and set it as an environment variable, otherwise stored API keys cannot be encrypted.",
    );
    this.name = "MissingAppSecretError";
  }
}

function key(): Buffer {
  if (cachedKey) return cachedKey;
  const secret = process.env.APP_SECRET;
  if (!secret || secret.length < 16) throw new MissingAppSecretError();
  cachedKey = scryptSync(secret, SALT, 32);
  return cachedKey;
}

/** Only for tests, which set APP_SECRET after this module is imported. */
export function resetKeyCache(): void {
  cachedKey = null;
}

/**
 * Called at boot so a missing secret stops the server, instead of letting it
 * answer its health check and then fail the first time somebody saves a key.
 */
export function assertAppSecret(): void {
  key();
}

/**
 * The owner's id is mixed in as additional authenticated data, so a ciphertext
 * copied from one account's row into another's fails to decrypt instead of
 * quietly handing over a working key.
 */
export function encryptSecret(ownerId: string, plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(ownerId, "utf8"));
  const body = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", iv.toString("base64url"), tag.toString("base64url"), body.toString("base64url")].join(
    ".",
  );
}

export function decryptSecret(ownerId: string, token: string): string {
  const [version, iv, tag, body] = token.split(".");
  if (version !== "v1" || !iv || !tag || !body) {
    throw new Error("Stored secret is not in a format this version understands.");
  }
  const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64url"));
  decipher.setAAD(Buffer.from(ownerId, "utf8"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(body, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

/** Constant time comparison for tokens that arrive from a request. */
export function safeEquals(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
