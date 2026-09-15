import { beforeAll, describe, expect, it } from "vitest";

process.env.EMBEDDED_DB_DIR = "memory://";
delete process.env.DATABASE_URL;

const { migrate } = await import("@/lib/migrate");
const users = await import("@/lib/auth/users");

beforeAll(async () => {
  await migrate();
});

describe("accounts", () => {
  it("creates an account and its empty settings row together", async () => {
    const account = await users.createUser({
      name: "Fauzul",
      email: "Fauzul@Example.COM ",
      phone: "081234567890",
      password: "a-good-long-password",
    });
    expect(account.email).toBe("fauzul@example.com");
    expect(account.name).toBe("Fauzul");
    expect(account.password_hash).not.toContain("a-good-long-password");

    const { query } = await import("@/lib/db");
    const { rows } = await query("select user_id from user_settings where user_id = $1", [
      account.id,
    ]);
    expect(rows).toHaveLength(1);
  });

  it("refuses a second account on the same email, whatever the casing", async () => {
    await users.createUser({
      name: "One",
      email: "taken@example.com",
      phone: "080",
      password: "a-good-long-password",
    });
    await expect(
      users.createUser({
        name: "Two",
        email: "TAKEN@example.com",
        phone: "080",
        password: "another-long-password",
      }),
    ).rejects.toBeInstanceOf(users.EmailTakenError);
  });

  it("signs in with the right password and refuses the wrong one", async () => {
    await users.createUser({
      name: "Signin",
      email: "signin@example.com",
      phone: "080",
      password: "correct-horse-battery",
    });
    expect(await users.authenticate("signin@example.com", "correct-horse-battery")).not.toBeNull();
    expect(await users.authenticate("SIGNIN@example.com", "correct-horse-battery")).not.toBeNull();
    expect(await users.authenticate("signin@example.com", "wrong")).toBeNull();
  });

  it("does the same work for an unknown email, so the form cannot be used to find accounts", async () => {
    const start = Date.now();
    expect(await users.authenticate("nobody@example.com", "whatever")).toBeNull();
    // The dummy verification runs scrypt, so this is not an instant return.
    expect(Date.now() - start).toBeGreaterThan(5);
  });

  it("changes a password and stops accepting the old one", async () => {
    const account = await users.createUser({
      name: "Changer",
      email: "changer@example.com",
      phone: "080",
      password: "first-password-here",
    });
    await users.changePassword(account.id, "second-password-here");
    expect(await users.authenticate("changer@example.com", "first-password-here")).toBeNull();
    expect(await users.authenticate("changer@example.com", "second-password-here")).not.toBeNull();
  });

  it("updates the profile without touching the password", async () => {
    const account = await users.createUser({
      name: "Before",
      email: "profile@example.com",
      phone: "080",
      password: "keep-this-password",
    });
    await users.updateProfile(account.id, { name: "After", phone: "0899" });
    const back = await users.findByEmail("profile@example.com");
    expect(back?.name).toBe("After");
    expect(back?.phone).toBe("0899");
    expect(await users.authenticate("profile@example.com", "keep-this-password")).not.toBeNull();
  });
});
