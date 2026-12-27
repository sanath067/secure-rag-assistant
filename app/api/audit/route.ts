import { readAuditLog } from "@/lib/ask";
import { currentUser } from "@/lib/current-user";

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Please log in again." }, { status: 401 });
  if (user.role !== "admin") return Response.json({ error: "Admins only." }, { status: 403 });
  return Response.json(await readAuditLog(user));
}
