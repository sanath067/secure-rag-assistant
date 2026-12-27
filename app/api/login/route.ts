import { cookies } from "next/headers";
import { login } from "@/lib/login";
import { COOKIE, createToken, SESSION_SECONDS, VISIT_COOKIE, visitId } from "@/lib/session";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (typeof body?.email !== "string" || typeof body?.password !== "string") {
    return Response.json({ error: "Enter your email and password." }, { status: 400 });
  }
  // Vercel sets this header itself, so a visitor cannot fake it there.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const user = await login(body.email, body.password, ip);
  if (user === "locked") {
    return Response.json({ error: "Too many wrong attempts. Try again in 15 minutes." }, { status: 429 });
  }
  if (!user) return Response.json({ error: "Wrong email or password." }, { status: 401 });

  const jar = await cookies();
  const visit = visitId(jar.get(VISIT_COOKIE)?.value);
  const options = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" } as const;
  jar.set(VISIT_COOKIE, visit, options); // no maxAge: gone when the browser closes
  jar.set(COOKIE, await createToken({ ...user, visit }), { ...options, maxAge: SESSION_SECONDS });
  return Response.json({ email: user.email, role: user.role });
}
