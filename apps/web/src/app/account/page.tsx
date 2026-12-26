import Link from "next/link";
import { redirect } from "next/navigation";

import { getSession } from "~/server/auth";
import { PasskeyManager } from "./passkey-manager";

export default async function AccountPage() {
  const session = await getSession();

  if (!session) {
    redirect("/sign-in");
  }

  return (
    <main className="container flex min-h-screen max-w-sm flex-col justify-center gap-6">
      <div>
        <h1 className="text-2xl font-bold">Account</h1>
        <p className="text-muted-foreground">{session.user.email}</p>
      </div>
      <PasskeyManager />
      <Link href="/">Back home</Link>
    </main>
  );
}
