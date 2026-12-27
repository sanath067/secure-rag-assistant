import { generateAnswer, NOT_FOUND } from "./ai";
import { query } from "./db";
import { isInjection } from "./guard";
import { retrieve } from "./retrieve";
import type { AskResult, AuditRow, User } from "./types";

export const BLOCKED = "This question was blocked because it looks like an attempt to change the assistant's rules.";

async function answer(user: User, question: string): Promise<AskResult> {
  if (isInjection(question)) return { answer: BLOCKED, outcome: "blocked", sources: [] };

  const sources = await retrieve(question, user.role);
  const text = await generateAnswer(question, sources);
  // The same reply covers "does not exist" and "you may not see it", so it
  // gives away nothing about restricted documents.
  if (text.includes(NOT_FOUND)) return { answer: NOT_FOUND, outcome: "not_found", sources: [] };

  const cited = new Set(
    [...text.matchAll(/\[([\d,\s]+)\]/g)].flatMap((m) => m[1].split(",").map(Number)),
  );
  return { answer: text, outcome: "answered", sources: sources.filter((s) => cited.has(s.number)) };
}

/** Answers a question and records it. If the record cannot be saved, no answer is returned. */
export async function ask(user: User, question: string): Promise<AskResult> {
  try {
    const result = await answer(user, question);
    await audit(user, question, result);
    return result;
  } catch (error) {
    await audit(user, question, { answer: "", outcome: "error", sources: [] }).catch(() => {});
    throw error;
  }
}

function audit(user: User, question: string, result: AskResult) {
  return query(
    `insert into audit_log (user_email, role, question, answer, outcome, sources, visit)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [user.email, user.role, question, result.answer, result.outcome, result.sources.map((s) => `${s.source}: ${s.heading}`), user.visit ?? null],
  );
}

/** Protects the API quota: at most `max` questions per user per minute. */
export async function isRateLimited(user: User, max = 10): Promise<boolean> {
  const [row] = await query<{ count: number }>(
    `select count(*)::int as count from audit_log
      where user_email = $1 and created_at > now() - interval '1 minute'`,
    [user.email],
  );
  return row.count >= max;
}

/** The owner sees every question. Other admins see only those from their own visit. */
export async function readAuditLog(user: User): Promise<AuditRow[]> {
  if (user.role !== "admin") throw new Error("Only admins can read the audit log");
  return query<AuditRow>(
    `select id, created_at, user_email, role, question, answer, outcome, sources
       from audit_log where $1 or visit = $2
      order by id desc limit 100`,
    [user.owner === true, user.visit ?? null],
  );
}
