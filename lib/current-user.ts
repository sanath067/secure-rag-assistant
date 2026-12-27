import { cookies } from "next/headers";
import { COOKIE, readToken } from "./session";

export const currentUser = async () => readToken((await cookies()).get(COOKIE)?.value);
