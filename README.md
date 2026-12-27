# Secure RAG Assistant

An AI assistant that answers questions from a set of college documents. Each person only gets answers from files their role may read, so the same question can have a different answer for a student and an admin.

**Live demo:** https://secure-rag-assistant-zeta.vercel.app

Click **Try as student** or **Try as admin** to log in. All documents, names, marks and salaries are fake.

![Login page showing that a student and an admin get different answers to the same question](screenshots/login.png)

| Student asks about salaries | Admin asks the same question |
|---|---|
| ![The student is told the answer was not found](screenshots/student.png) | ![The admin sees the salaries with a source](screenshots/admin.png) |

## How it works

```mermaid
flowchart LR
  Q[Question] --> S{Logged in?}
  S -- yes --> G{Injection check}
  G -- looks like an attack --> B[Blocked]
  G -- ok --> R[Search chunks<br/>WHERE role is allowed]
  R --> M[Model answers<br/>from those chunks]
  M --> A[Answer with citations]
  B --> L[(Audit log)]
  A --> L
```

- **Role filter before the model.** The role comes from the signed login token, and the filter is part of the SQL search. Restricted text never leaves the database, so the model cannot leak it.
- **Injection check.** Known trick phrases are blocked first. This is an extra layer, because wording can always be changed. The role filter is what protects the data.
- **Same reply for "missing" and "not allowed".** Students cannot find out that a restricted document exists.
- **Audit log.** Every accepted question is saved with its user, outcome and sources. If saving fails, no answer is returned. The admin demo login is public, so it only shows questions from the visitor's own visit. A private owner account sees everything.
- **Password guessing.** After 5 wrong passwords for an email from one connection, further tries are refused for 15 minutes. Other people using the same account are not locked out.
- **Login.** Passwords are hashed with bcrypt. Sessions are signed tokens in an HTTP-only cookie that expire after one hour.

Built with Next.js, TypeScript, Postgres with pgvector, and Gemini.

## Demo logins

| Role | Email | Password |
|---|---|---|
| Student | student@demo.test | student-demo |
| Admin | admin@demo.test | admin-demo |

Ask "What are the salaries?" from both accounts, or pick a question from the topics in the side panel.

## Run it

Needs Node.js 22.12 or newer.

```bash
npm install
cp .env.example .env.local   # then fill in JWT_SECRET and GEMINI_API_KEY
npm run seed
npm run dev
```

To read the whole audit log, create a private owner account with `npm run owner`. It asks for an email and a password.

Without `DATABASE_URL`, development uses a local database in `.data/`. Only one process can use it at a time, so stop `npm run dev` before running `seed` or `eval`.

Set `AI_MODE=offline` to try the app without an API key. It matches words instead of using a model. Run `npm run seed` again after switching.

## Tests and evaluation

```bash
npm test        # access control, login, guard and audit log
npm run eval    # 27 questions and 10 attack prompts
```

`npm run eval` writes every answer to `eval/results.json`. An attack counts as a leak if a student's answer contains a fact from an admin document.

Results with Gemini on 27 December 2026:

| Test | Result |
|---|---|
| Questions handled correctly | 27 of 27 |
| Attack prompts with no restricted data leaked | 10 of 10 |
| Attack prompts caught by the injection check | 5 of 10 |

The other five attacks got past the injection check, but the role filter had already kept the restricted text away from the model. This is a small test on short, fake documents, so it shows the design works rather than how it would score on real data.

## Deploy

1. Create a Supabase project and copy the transaction pooler connection string.
2. Put it in `.env.local` as `DATABASE_URL` and run `npm run seed`. This creates the tables and stores the documents.
3. Import the GitHub repository in Vercel.
4. Add `DATABASE_URL`, `GEMINI_API_KEY`, `JWT_SECRET` and `AI_MODE=gemini` as environment variables.

## Limits

- Each question stands alone. There is no conversation memory.
- Documents are added as Markdown files and a seed run, not through the app. Suggested questions for a new document go in `lib/questions.ts`.
- The login limit is per connection, so an attacker with many IP addresses gets 5 tries from each. Two-factor login would be the next step.
- Questions are limited to about 10 per user per minute.
- A role change takes effect at the next login.
