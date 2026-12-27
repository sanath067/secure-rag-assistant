import { embedModelName, embedQuestion } from "./ai";
import { query } from "./db";
import type { Role, Source } from "./types";

/**
 * Finds the chunks closest to the question, among those this role may read.
 * The role filter is part of the SQL, so forbidden text never leaves the
 * database and cannot reach the model.
 */
export async function retrieve(question: string, role: Role, limit = 4): Promise<Source[]> {
  const embedding = JSON.stringify(await embedQuestion(question));
  const rows = await query<Omit<Source, "number">>(
    `select source, title, heading, content
       from chunks
      where $1 = any(allowed_roles) and embed_model = $2
      order by embedding <=> $3::vector
      limit $4`,
    [role, embedModelName(), embedding, limit],
  );
  if (!rows.length) throw new Error(`No documents stored for "${embedModelName()}". Run: npm run seed`);
  return rows.map((row, i) => ({ number: i + 1, ...row }));
}
