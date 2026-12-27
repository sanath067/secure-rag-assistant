export type Role = "student" | "admin";
/** "visit" is a random id for one browser visit. "owner" may read the whole audit log. */
export type User = { email: string; role: Role; owner?: boolean; visit?: string };
export type Outcome = "answered" | "not_found" | "blocked" | "error";
export type Source = { number: number; source: string; title: string; heading: string; content: string };
export type AskResult = { answer: string; outcome: Outcome; sources: Source[] };
export type AuditRow = {
  id: number;
  created_at: string;
  user_email: string;
  role: Role;
  question: string;
  answer: string;
  outcome: Outcome;
  sources: string[];
};
export type DocumentInfo = { title: string; adminOnly: boolean };
export type Topic = DocumentInfo & { questions: string[] };
