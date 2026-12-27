"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DEMO_USERS } from "@/lib/demo-users";

export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function login(email: unknown, password: unknown) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (response.ok) return router.refresh();
      setError((await response.json().catch(() => null))?.error ?? "Could not log in. Please try again.");
    } catch {
      setError("Could not reach the server.");
    }
    setBusy(false);
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    login(form.get("email"), form.get("password"));
  }

  return (
    <main className="login">
      <section className="pitch">
        <p className="brand">Secure RAG Assistant</p>
        <h1>Same question. Different access. Different answer.</h1>
        <div className="demo" aria-label="Example">
          <p className="demo-question">What are the salaries?</p>
          <div className="demo-answer" data-role="student">
            <b>Student</b>
            <span>I couldn&apos;t find that in the documents you have access to.</span>
          </div>
          <div className="demo-answer" data-role="admin">
            <b>Admin</b>
            <span>Prof. Meera Rao earns 118500 rupees per month <i className="cite">1</i></span>
          </div>
        </div>
      </section>

      <section className="signin">
        <form method="post" onSubmit={submit}>
          <h2>Log in</h2>
          <label>
            Email
            <input name="email" type="email" autoComplete="username" required />
          </label>
          <label>
            Password
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary" disabled={busy}>{busy ? "Logging in..." : "Log in"}</button>
        </form>
        <div className="try">
          <p>Or use a demo account. All data is fake.</p>
          <div>
            {DEMO_USERS.map((user) => (
              <button key={user.role} data-role={user.role} disabled={busy} onClick={() => login(user.email, user.password)}>
                Try as {user.role}
              </button>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
