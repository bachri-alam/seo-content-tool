import { describe, expect, it } from "vitest";
import { DUMMY_HASH, hashPassword, verifyPassword } from "@/lib/auth/password";

describe("password hashing", () => {
  it("accepts the right password", async () => {
    const stored = await hashPassword("correct horse battery");
    expect(await verifyPassword("correct horse battery", stored)).toBe(true);
  });

  it("rejects the wrong password", async () => {
    const stored = await hashPassword("correct horse battery");
    expect(await verifyPassword("correct horse batteru", stored)).toBe(false);
    expect(await verifyPassword("", stored)).toBe(false);
  });

  it("never stores the password itself", async () => {
    const stored = await hashPassword("plaintext-should-not-appear");
    expect(stored).not.toContain("plaintext-should-not-appear");
  });

  it("gives two accounts with the same password different hashes", async () => {
    const a = await hashPassword("shared password");
    const b = await hashPassword("shared password");
    expect(a).not.toBe(b);
    expect(await verifyPassword("shared password", a)).toBe(true);
    expect(await verifyPassword("shared password", b)).toBe(true);
  });

  it("records its parameters so the cost can be raised later", async () => {
    const stored = await hashPassword("x");
    const [scheme, n, r, p] = stored.split("$");
    expect(scheme).toBe("scrypt");
    expect(Number(n)).toBeGreaterThanOrEqual(16384);
    expect(Number(r)).toBe(8);
    expect(Number(p)).toBe(1);
  });

  it("still verifies a hash made with weaker parameters", async () => {
    // Simulates a row written before the cost was raised.
    const weak = await hashPassword("legacy");
    const rewritten = weak.replace(/^scrypt\$\d+/, "scrypt$16384");
    expect(await verifyPassword("legacy", rewritten)).toBe(true);
  });

  it("returns false for a malformed stored value instead of throwing", async () => {
    expect(await verifyPassword("x", "")).toBe(false);
    expect(await verifyPassword("x", "bcrypt$a$b")).toBe(false);
    expect(await verifyPassword("x", "scrypt$a$b$c$d$e")).toBe(false);
  });

  it("has a dummy hash that verifies against nothing", async () => {
    expect(await verifyPassword("anything", DUMMY_HASH)).toBe(false);
  });
});
