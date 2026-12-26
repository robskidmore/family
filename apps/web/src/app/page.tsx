import { redirect } from "next/navigation";

import { getSession } from "~/server/auth";
import { createCaller } from "~/trpc/server";
import { SignOutButton } from "./sign-out-button";

export default async function HomePage() {
  const session = await getSession();

  if (!session) {
    return (
      <main className="container flex min-h-screen flex-col items-center justify-center gap-4">
        <h1 className="text-4xl font-bold">Family</h1>
        <p className="text-muted-foreground">
          Shared calendar, lists and chores for your Household.
        </p>
        <div className="flex gap-4">
          <a href="/sign-up">Sign up</a>
          <a href="/sign-in">Sign in</a>
        </div>
      </main>
    );
  }

  const caller = await createCaller();
  const [household] = await caller.household.listMine();
  if (!household) {
    redirect("/setup");
  }

  return (
    <main className="container flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-4xl font-bold">{household.name}</h1>
      <p className="text-muted-foreground">
        Shared calendar, lists and chores for your Household.
      </p>
      <div className="flex gap-4">
        <a href="/members">Members</a>
        <a href="/account">Account</a>
        <SignOutButton />
      </div>
    </main>
  );
}
