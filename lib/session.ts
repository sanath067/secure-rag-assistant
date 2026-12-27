import { jwtVerify, SignJWT } from "jose";
import type { User } from "./types";

export const COOKIE = "session";
export const VISIT_COOKIE = "visit";
export const SESSION_SECONDS = 60 * 60;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** Keeps the same visit id when someone switches accounts in one browser. */
export const visitId = (cookie: string | undefined) => (cookie && UUID.test(cookie) ? cookie : crypto.randomUUID());

function secret(): Uint8Array {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) throw new Error("JWT_SECRET must be at least 32 characters");
  return new TextEncoder().encode(value);
}

export function createToken(user: User & { visit: string }): Promise<string> {
  return new SignJWT({ role: user.role, owner: user.owner === true, visit: user.visit })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.email)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(secret());
}

export async function readToken(token: string | undefined): Promise<User | null> {
  if (!token) return null;
  const key = secret();
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    if (!payload.sub || (payload.role !== "student" && payload.role !== "admin")) return null;
    if (typeof payload.visit !== "string" || !UUID.test(payload.visit)) return null;
    return {
      email: payload.sub,
      role: payload.role,
      owner: payload.role === "admin" && payload.owner === true,
      visit: payload.visit,
    };
  } catch {
    return null;
  }
}
