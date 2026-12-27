import { isOffline } from "@/lib/ai";
import { currentUser } from "@/lib/current-user";
import Assistant from "./assistant";
import LoginForm from "./login-form";

export default async function Page() {
  const user = await currentUser();
  return user ? <Assistant user={user} offline={isOffline()} /> : <LoginForm />;
}
