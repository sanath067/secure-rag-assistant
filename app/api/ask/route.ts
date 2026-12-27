import { ask, isRateLimited } from "@/lib/ask";
import { currentUser } from "@/lib/current-user";

export const maxDuration = 30;

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Please log in again." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!question || question.length > 500) {
    return Response.json({ error: "Enter a question of up to 500 characters." }, { status: 400 });
  }

  try {
    if (await isRateLimited(user)) {
      return Response.json({ error: "Too many questions. Wait a minute and try again." }, { status: 429 });
    }
    return Response.json(await ask(user, question));
  } catch (error) {
    console.error("ask failed", error);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
