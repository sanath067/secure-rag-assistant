import { currentUser } from "@/lib/current-user";
import { query } from "@/lib/db";
import type { AuditRow } from "@/lib/types";

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Please log in again." }, { status: 401 });
  if (user.role !== "admin") return Response.json({ error: "Admins only." }, { status: 403 });
  return Response.json(await query<AuditRow>("select * from audit_log order by id desc limit 100"));
}
