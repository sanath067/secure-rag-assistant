import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import bcrypt from "bcryptjs";
import { embedDocuments, embedModelName } from "./ai";
import { chunkBody, parseDocument } from "./chunk";
import { exec, query } from "./db";

// Public on purpose: these accounts only ever see fake data.
export const DEMO_USERS = [
  { email: "student@demo.test", password: "student-demo", role: "student" },
  { email: "admin@demo.test", password: "admin-demo", role: "admin" },
];

/** Creates the tables, the demo users and the document chunks. Safe to run again; the audit log is kept. */
export async function seed(root = process.cwd()): Promise<number> {
  await exec(readFileSync(join(root, "db/schema.sql"), "utf8"));

  for (const user of DEMO_USERS) {
    await query(
      `insert into users (email, password_hash, role) values ($1, $2, $3)
       on conflict (email) do update set password_hash = excluded.password_hash, role = excluded.role`,
      [user.email, await bcrypt.hash(user.password, 10), user.role],
    );
  }

  const dir = join(root, "documents");
  const chunks = readdirSync(dir)
    .filter((file) => file.endsWith(".md"))
    .flatMap((source) => {
      const doc = parseDocument(readFileSync(join(dir, source), "utf8"));
      return chunkBody(doc.body).map((chunk) => ({ source, title: doc.title, roles: doc.roles, ...chunk }));
    });

  // Embed first, so a failed API call leaves the old chunks in place.
  const vectors = await embedDocuments(chunks.map((c) => ({ title: c.title, text: `${c.heading}\n${c.content}` })));

  await query("delete from chunks");
  for (const [i, c] of chunks.entries()) {
    await query(
      `insert into chunks (source, title, heading, content, allowed_roles, embed_model, embedding)
       values ($1, $2, $3, $4, $5, $6, $7::vector)`,
      [c.source, c.title, c.heading, c.content, c.roles, embedModelName(), JSON.stringify(vectors[i])],
    );
  }
  return chunks.length;
}
