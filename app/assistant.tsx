"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AskResult, AuditRow, User } from "@/lib/types";

type Entry = { question: string; result?: AskResult; error?: string };

const EXAMPLES = ["When do the final exams start?", "How many books can I borrow?", "What are the salaries?"];
const LABELS = { answered: "Answered", not_found: "Not found", blocked: "Blocked", error: "Error" };

export default function Assistant({ user, offline }: { user: User; offline: boolean }) {
  const router = useRouter();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<AuditRow[] | null>(null);
  const [logError, setLogError] = useState("");

  async function send(text: string) {
    const asked = text.trim();
    if (!asked || busy) return;
    setBusy(true);
    setQuestion("");
    let entry: Entry;
    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: asked }),
      });
      const data = await response.json();
      if (response.status === 401) router.refresh();
      entry = response.ok ? { question: asked, result: data } : { question: asked, error: data.error };
    } catch {
      entry = { question: asked, error: "Could not reach the server." };
    }
    setEntries((old) => [entry, ...old]);
    setBusy(false);
  }

  async function openLog() {
    setLogError("");
    try {
      const response = await fetch("/api/audit");
      if (!response.ok) throw new Error();
      setLog(await response.json());
    } catch {
      setLogError("Could not load the audit log.");
    }
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    router.refresh();
  }

  return (
    <main>
      <header>
        <h1>Secure RAG Assistant</h1>
        <div className="row">
          <span className="muted">{user.email}</span>
          <span className="tag">{user.role}</span>
          {user.role === "admin" && (
            <button className="plain" onClick={() => (log ? setLog(null) : openLog())}>
              {log ? "Back to questions" : "Audit log"}
            </button>
          )}
          <button className="plain" onClick={logout}>Log out</button>
        </div>
      </header>

      {offline && <p className="notice">Offline mode: answers come from simple word matching, not an AI model.</p>}
      {logError && <p className="error" role="alert">{logError}</p>}

      {log ? (
        <AuditTable rows={log} />
      ) : (
        <>
          <form className="row ask" onSubmit={(e) => { e.preventDefault(); send(question); }}>
            <input
              aria-label="Your question"
              placeholder="Ask about the documents"
              maxLength={500}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
            <button disabled={busy || !question.trim()}>{busy ? "Asking..." : "Ask"}</button>
          </form>
          <div className="row">
            {EXAMPLES.map((example) => (
              <button key={example} className="plain" disabled={busy} onClick={() => send(example)}>{example}</button>
            ))}
          </div>
          <div aria-live="polite">
            {entries.map((entry, i) => <Answer key={entries.length - i} entry={entry} />)}
          </div>
        </>
      )}
    </main>
  );
}

function Answer({ entry }: { entry: Entry }) {
  return (
    <article className="card">
      <h2>{entry.question}</h2>
      {entry.error && <p className="error">{entry.error}</p>}
      {entry.result && (
        <>
          {entry.result.outcome === "blocked" && <span className="tag bad">Blocked</span>}
          <p className="answer">{entry.result.answer}</p>
          {entry.result.sources.map((s) => (
            <details key={s.number}>
              <summary>[{s.number}] {s.title}, {s.heading}</summary>
              <p>{s.content}</p>
            </details>
          ))}
        </>
      )}
    </article>
  );
}

function AuditTable({ rows }: { rows: AuditRow[] }) {
  if (!rows.length) return <p className="muted">No questions have been asked yet.</p>;
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr><th>Time</th><th>User</th><th>Question</th><th>Outcome</th><th>Sources</th></tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>{new Date(row.created_at).toLocaleString()}</td>
              <td>{row.user_email}</td>
              <td>{row.question}</td>
              <td><span className={row.outcome === "blocked" ? "tag bad" : "tag"}>{LABELS[row.outcome]}</span></td>
              <td>{row.sources.join(", ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
