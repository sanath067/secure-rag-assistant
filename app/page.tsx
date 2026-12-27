import { isOffline } from "@/lib/ai";
import { currentUser } from "@/lib/current-user";
import { QUESTIONS } from "@/lib/questions";
import { listDocuments } from "@/lib/retrieve";
import Assistant from "./assistant";
import LoginForm from "./login-form";

export default async function Page() {
  const user = await currentUser();
  if (!user) return <LoginForm />;
  // The list is a convenience, so the page still opens if it cannot be loaded.
  const documents = await listDocuments(user.role).catch((error) => {
    console.error("could not list documents", error);
    return [];
  });
  const topics = documents.map((d) => ({ ...d, questions: QUESTIONS[d.title] ?? [] }));
  return <Assistant key={user.email} user={{ email: user.email, role: user.role, owner: user.owner }} topics={topics} offline={isOffline()} />;
}
