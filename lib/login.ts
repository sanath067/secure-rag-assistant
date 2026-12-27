import bcrypt from "bcryptjs";
import { query } from "./db";
import type { User } from "./types";

// Compared against when the email is unknown, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync("no-such-user", 10);

export async function checkLogin(email: string, password: string): Promise<User | null> {
  const [user] = await query<User & { password_hash: string }>(
    "select email, role, password_hash from users where email = $1",
    [email.trim().toLowerCase()],
  );
  const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  return user && ok ? { email: user.email, role: user.role } : null;
}
