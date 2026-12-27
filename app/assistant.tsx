"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { AskResult, Topic, User } from "@/lib/types";
import AuditLog from "./audit-log";

type Entry = { id: number; question: string; result?: AskResult; error?: string };

const EXAMPLES = {
  student: ["When do the final exams start?", "How much is a single room in the hostel?", "How do I apply for a scholarship?", "What are the salaries?"],
  admin: ["What are the salaries?", "Which company hired Ananya Bhat?", "How much of the budget is for lab equipment?", "Which professor got the best feedback?"],
};

type Props = { user: User; topics: Topic[]; offline: boolean };

export default function Assistant({ user, topics, offline }: Props) {
  const router = useRouter();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<"ask" | "log">("ask");
  const [showTopics, setShowTopics] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (entries.length) end.current?.scrollIntoView({ block: "end" });
  }, [entries]);

  async function send(text: string) {
    const asked = text.trim();
    if (!asked || busy) return;
    const id = entries.length;
    setBusy(true);
    setView("ask");
    setShowTopics(false);
    setQuestion("");
    setEntries((old) => [...old, { id, question: asked }]);
    let update: Partial<Entry>;
    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: asked }),
      });
      const data = await response.json();
      if (response.status === 401) router.refresh();
      update = response.ok ? { result: data } : { error: data.error };
    } catch {
      update = { error: "Could not reach the server." };
    }
    setEntries((old) => old.map((entry) => (entry.id === id ? { ...entry, ...update } : entry)));
    setBusy(false);
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" }).catch(() => {});
    router.refresh();
  }

  return (
    <div className="app" data-role={user.role}>
      <aside>
        <p className="brand">Secure RAG Assistant</p>
        <div className="who">
          <span className="role">{user.role}</span>
          <span className="email">{user.email}</span>
        </div>
        <nav>
          {user.role === "admin" && (
            <>
              <button aria-pressed={view === "ask"} onClick={() => setView("ask")}>Ask</button>
              <button aria-pressed={view === "log"} onClick={() => setView("log")}>Audit log</button>
            </>
          )}
          <button className="topics-toggle" aria-expanded={showTopics} onClick={() => setShowTopics(!showTopics)}>Topics</button>
          <button onClick={logout}>Log out</button>
        </nav>
        {topics.length > 0 && (
          <div className={showTopics ? "topics open" : "topics"}>
            <h2>Pick a topic to see questions</h2>
            {topics.map((topic) => (
              <details key={topic.title} name="topic">
                <summary>{topic.title}{topic.adminOnly && <small>Admin only</small>}</summary>
                {topic.questions.map((q) => (
                  <button key={q} disabled={busy} onClick={() => send(q)}>{q}</button>
                ))}
                {!topic.questions.length && <p>Type your own question about this file.</p>}
              </details>
            ))}
          </div>
        )}
      </aside>

      <main>
        {offline && <p className="notice">Offline mode: answers come from simple word matching, not an AI model.</p>}
        {view === "log" ? (
          <AuditLog owner={user.owner === true} />
        ) : (
          <>
            <div className="thread" aria-live="polite">
              {!entries.length && (
                <div className="welcome">
                  <h1>What would you like to know?</h1>
                  <p>Pick a question from the topics, or type your own. Answers come only from the files your role can read.</p>
                  <div className="examples">
                    {EXAMPLES[user.role].map((example) => (
                      <button key={example} onClick={() => send(example)}>{example}</button>
                    ))}
                  </div>
                </div>
              )}
              {entries.map((entry) => <Exchange key={entry.id} entry={entry} />)}
              <div ref={end} />
            </div>
            <form className="composer" onSubmit={(event) => { event.preventDefault(); send(question); }}>
              <input
                aria-label="Your question"
                placeholder="Ask about the college documents"
                maxLength={500}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
              />
              <button className="primary" disabled={busy || !question.trim()}>Ask</button>
            </form>
          </>
        )}
      </main>
    </div>
  );
}

function Exchange({ entry: { question, result, error } }: { entry: Entry }) {
  const [open, setOpen] = useState<number | null>(null);
  const toggle = (number: number) => setOpen(open === number ? null : number);
  const shown = result?.sources.find((s) => s.number === open);

  return (
    <article>
      <h2 className="question">{question}</h2>
      {!result && !error && <p className="waiting">Searching your files...</p>}
      {error && <p className="error">{error}</p>}
      {result && (
        <div className={`reply ${result.outcome}`}>
          {result.outcome === "blocked" && <b className="flag">Blocked</b>}
          <p className="answer"><AnswerText result={result} onCite={toggle} /></p>
          {result.sources.length > 0 && (
            <div className="sources">
              {result.sources.map((s) => (
                <button key={s.number} aria-expanded={open === s.number} onClick={() => toggle(s.number)}>
                  <i className="cite">{s.number}</i>{s.title}: {s.heading}
                </button>
              ))}
            </div>
          )}
          {shown && <blockquote>{shown.content}</blockquote>}
        </div>
      )}
    </article>
  );
}

/** Turns [1] and [1, 2] in the answer into buttons that open the source. */
function AnswerText({ result, onCite }: { result: AskResult; onCite: (number: number) => void }) {
  return result.answer.split(/(\[[\d,\s]+\])/).map((part, i) => {
    if (i % 2 === 0) return part;
    return part.slice(1, -1).split(",").map(Number)
      .filter((n) => result.sources.some((s) => s.number === n))
      .map((n) => (
        <button key={`${i}-${n}`} className="cite" aria-label={`Show source ${n}`} onClick={() => onCite(n)}>{n}</button>
      ));
  });
}
