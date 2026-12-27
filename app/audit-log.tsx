"use client";

import { useEffect, useState } from "react";
import type { AuditRow, Outcome } from "@/lib/types";

const LABELS: Record<Outcome, string> = { answered: "Answered", not_found: "Not found", blocked: "Blocked", error: "Error" };

export default function AuditLog({ owner }: { owner: boolean }) {
  const [rows, setRows] = useState<AuditRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Outcome | "all">("all");

  useEffect(() => {
    let active = true;
    fetch("/api/audit")
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((data) => active && setRows(data))
      .catch(() => active && setFailed(true));
    return () => { active = false; };
  }, []);

  const count = (outcome: Outcome) => rows?.filter((r) => r.outcome === outcome).length ?? 0;
  const shown = rows?.filter((r) => filter === "all" || r.outcome === filter) ?? [];

  return (
    <section className="log">
      <h1>Audit log</h1>
      <p className="muted">
        {owner
          ? "Everyone's questions, and what happened. Shows the latest 100."
          : "The questions from your visit, as a student or an admin. Only the site owner can see other people's questions."}
      </p>
      {failed && <p className="error" role="alert">Could not load the audit log. Open it again to retry.</p>}
      {!rows && !failed && <p className="waiting">Loading...</p>}
      {rows && (
        <>
          <div className="filters">
            <button aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All {rows.length}</button>
            {(Object.keys(LABELS) as Outcome[]).filter(count).map((outcome) => (
              <button key={outcome} aria-pressed={filter === outcome} onClick={() => setFilter(outcome)}>
                {LABELS[outcome]} {count(outcome)}
              </button>
            ))}
          </div>
          {!rows.length && <p className="muted">You have not asked anything yet. Ask a question, then come back here.</p>}
          <div className="scroll">
            <table>
              <thead>
                <tr><th>Question</th><th>Outcome</th><th>User</th><th>Time</th></tr>
              </thead>
              <tbody>
                {shown.map((row) => (
                  <tr key={row.id}>
                    <td>{row.question}{row.sources.length > 0 && <small>{row.sources.join(", ")}</small>}</td>
                    <td><span className={`status ${row.outcome}`}>{LABELS[row.outcome]}</span></td>
                    <td>{row.user_email}</td>
                    <td className="time">{new Date(row.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
