import { cookies } from "next/headers";
import { checkLogin } from "@/lib/login";
import { COOKIE, createToken, SESSION_SECONDS } from "@/lib/session";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (typeof body?.email !== "string" || typeof body?.password !== "string") {
    return Response.json({ error: "Enter your email and password." }, { status: 400 });
  }
  const user = await checkLogin(body.email, body.password);
  if (!user) return Response.json({ error: "Wrong email or password." }, { status: 401 });

  (await cookies()).set(COOKIE, await createToken(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_SECONDS,
    path: "/",
  });
  return Response.json(user);
}
