import { randomUUID } from "node:crypto";
import { query, withTx } from "../db";
import { DUMMY_HASH, hashPassword, verifyPassword } from "./password";

export interface AccountRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  password_hash: string;
}

export class EmailTakenError extends Error {
  constructor() {
    super("An account with that email already exists.");
    this.name = "EmailTakenError";
  }
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function createUser(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
}): Promise<AccountRow> {
  const id = randomUUID();
  const email = normalizeEmail(input.email);
  const passwordHash = await hashPassword(input.password);

  try {
    return await withTx(async (tx) => {
      const { rows } = await tx.query<AccountRow>(
        `insert into users (id, name, email, phone, password_hash)
         values ($1,$2,$3,$4,$5)
         returning id, name, email, phone, password_hash`,
        [id, input.name.trim(), email, input.phone.trim(), passwordHash],
      );
      await tx.query("insert into user_settings (user_id) values ($1)", [id]);
      return rows[0];
    });
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === "23505" || /duplicate key|unique/i.test((err as Error).message)) {
      throw new EmailTakenError();
    }
    throw err;
  }
}

export async function findByEmail(email: string): Promise<AccountRow | null> {
  const { rows } = await query<AccountRow>(
    "select id, name, email, phone, password_hash from users where email = $1",
    [normalizeEmail(email)],
  );
  return rows[0] ?? null;
}

/**
 * Verifies a sign in. When no account matches, the work is still done against
 * a fixed hash so the response time cannot be used to discover which addresses
 * are registered.
 */
export async function authenticate(email: string, password: string): Promise<AccountRow | null> {
  const account = await findByEmail(email);
  const ok = await verifyPassword(password, account?.password_hash ?? DUMMY_HASH);
  return ok && account ? account : null;
}

export async function changePassword(userId: string, newPassword: string): Promise<void> {
  await query("update users set password_hash = $2, updated_at = now() where id = $1", [
    userId,
    await hashPassword(newPassword),
  ]);
}

export async function updateProfile(
  userId: string,
  input: { name: string; phone: string },
): Promise<void> {
  await query("update users set name = $2, phone = $3, updated_at = now() where id = $1", [
    userId,
    input.name.trim(),
    input.phone.trim(),
  ]);
}
