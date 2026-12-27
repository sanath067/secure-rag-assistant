import type { Role } from "./types";

// Public on purpose: these accounts only ever see fake data.
export const DEMO_USERS: { email: string; password: string; role: Role }[] = [
  { email: "student@demo.test", password: "student-demo", role: "student" },
  { email: "admin@demo.test", password: "admin-demo", role: "admin" },
];
