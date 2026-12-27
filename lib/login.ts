import { createHmac } from "node:crypto";
import bcrypt from "bcryptjs";
import { query } from "./db";
import type { Role, User } from "./types";

export const MAX_WRONG = 5;
const WINDOW = "15 minutes";

// Compared against when the email is unknown, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync("no-such-user", 10);

const normalize = (email: string) => email.trim().toLowerCase().slice(0, 254);

export async function checkLogin(email: string, password: string): Promise<User | null> {
  const [user] = await query<{ email: string; role: Role; is_owner: boolean; password_hash: string }>(
    "select email, role, is_owner, password_hash from users where email = $1",
    [normalize(email)],
  );
  const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  return user && ok ? { email: user.email, role: user.role, owner: user.is_owner } : null;
}

/**
 * Checks a login and stops password guessing. The limit is per email and
 * connection together, so an attacker cannot lock the real user out.
 */
export async function login(email: string, password: string, ip: string): Promise<User | null | "locked"> {
  const key = [normalize(email), hashIp(ip)];

  // Record the attempt before checking the password. Otherwise many guesses
  // sent at the same moment would all be checked before any was counted.
  await query(`delete from login_attempts where created_at < now() - interval '${WINDOW}'`);
  const [attempt] = await query<{ id: string }>(
    "insert into login_attempts (email, client) values ($1, $2) returning id",
    key,
  );
  const [{ count }] = await query<{ count: number }>(
    "select count(*)::int as count from login_attempts where email = $1 and client = $2",
    key,
  );
  if (count > MAX_WRONG) {
    // Refused tries are not kept, so the lock ends on time.
    await query("delete from login_attempts where id = $1", [attempt.id]);
    return "locked";
  }

  const user = await checkLogin(email, password);
  if (user) await query("delete from login_attempts where email = $1 and client = $2", key);
  return user;
}

function hashIp(ip: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return createHmac("sha256", secret).update(ip).digest("hex");
}
