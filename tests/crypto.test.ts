import { beforeAll, describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, resetKeyCache, safeEquals } from "@/lib/crypto";

beforeAll(() => {
  process.env.APP_SECRET = "a-long-enough-test-secret-value-for-scrypt";
  resetKeyCache();
});

describe("secret encryption", () => {
  it("round trips a value for its owner", () => {
    const token = encryptSecret("user-1", "nvapi-abc123");
    expect(token.startsWith("v1.")).toBe(true);
    expect(token).not.toContain("nvapi-abc123");
    expect(decryptSecret("user-1", token)).toBe("nvapi-abc123");
  });

  it("produces a different ciphertext every time", () => {
    const a = encryptSecret("user-1", "same-key");
    const b = encryptSecret("user-1", "same-key");
    expect(a).not.toBe(b);
    expect(decryptSecret("user-1", a)).toBe(decryptSecret("user-1", b));
  });

  it("refuses a ciphertext moved to a different account", () => {
    const token = encryptSecret("user-1", "nvapi-abc123");
    expect(() => decryptSecret("user-2", token)).toThrow();
  });

  it("refuses a tampered ciphertext rather than returning nonsense", () => {
    const token = encryptSecret("user-1", "nvapi-abc123");
    const parts = token.split(".");
    const body = Buffer.from(parts[3], "base64url");
    body[0] ^= 0xff;
    parts[3] = body.toString("base64url");
    expect(() => decryptSecret("user-1", parts.join("."))).toThrow();
  });

  it("rejects a token that is not in the expected shape", () => {
    expect(() => decryptSecret("user-1", "not-a-token")).toThrow(/format/i);
    expect(() => decryptSecret("user-1", "v2.a.b.c")).toThrow(/format/i);
  });

  it("handles a long value and one with unusual characters", () => {
    const value = `${"k".repeat(2000)} åäö 中文 \n\t"quoted"`;
    expect(decryptSecret("user-1", encryptSecret("user-1", value))).toBe(value);
  });
});

describe("safeEquals", () => {
  it("matches identical strings and rejects everything else", () => {
    expect(safeEquals("abc", "abc")).toBe(true);
    expect(safeEquals("abc", "abd")).toBe(false);
    expect(safeEquals("abc", "abcd")).toBe(false);
    expect(safeEquals("", "")).toBe(true);
  });
});
