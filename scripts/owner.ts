import { createInterface } from "node:readline";
import bcrypt from "bcryptjs";
import { closeDb, query } from "../lib/db";
import { DEMO_USERS } from "../lib/demo-users";

/** Asks for one line. Hidden answers are not shown while typing. */
function prompt(text: string, hidden = false): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  return new Promise((resolve) => {
    rl.question(text, (answer) => {
      rl.close();
      if (hidden) console.log();
      resolve(answer);
    });
    if (hidden) (rl as unknown as { _writeToOutput: () => void })._writeToOutput = () => {};
  });
}

async function main() {
  console.log(`Creating the owner account in ${process.env.DATABASE_URL ? "the DATABASE_URL database" : "the local database"}.`);
  const email = (await prompt("Owner email: ")).trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("That is not an email address.");
  if (DEMO_USERS.some((u) => u.email === email)) throw new Error("The demo accounts are public. Use another email.");

  const password = await prompt("Password (12 or more characters, hidden while you type): ", true);
  if (password.length < 12) throw new Error("The password needs at least 12 characters.");
  if (Buffer.byteLength(password) > 72) throw new Error("The password can be at most 72 bytes long.");
  if ((await prompt("Type it again: ", true)) !== password) throw new Error("The passwords do not match.");

  await query(
    `insert into users (email, password_hash, role, is_owner) values ($1, $2, 'admin', true)
     on conflict (email) do update set password_hash = excluded.password_hash, role = 'admin', is_owner = true`,
    [email, await bcrypt.hash(password, 12)],
  );
  console.log("Done. Log in on the website with this email and password.");
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(closeDb);
