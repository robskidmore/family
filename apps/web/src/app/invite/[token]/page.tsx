import { getSession } from "~/server/auth";
import { createCaller } from "~/trpc/server";
import { AcceptInviteButton } from "./accept-invite-button";

function roleLabel(role: string) {
  return role.charAt(0).toUpperCase() + role.slice(1);
}

export default async function InvitePage(props: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await props.params;
  const [session, caller] = await Promise.all([getSession(), createCaller()]);

  const preview = await caller.invite.preview({ token }).catch(() => null);

  if (!preview) {
    return (
      <main className="container flex min-h-screen max-w-sm flex-col justify-center gap-4">
        <h1 className="text-2xl font-bold">Invite link not valid</h1>
        <p className="text-muted-foreground">
          This invite has expired, been used, or been revoked.
        </p>
      </main>
    );
  }

  return (
    <main className="container flex min-h-screen max-w-sm flex-col justify-center gap-6">
      <div>
        <h1 className="text-2xl font-bold">Join {preview.householdName}</h1>
        <p className="text-muted-foreground">
          You&apos;ve been invited to join as {roleLabel(preview.role)}.
        </p>
      </div>
      {session ? (
        <AcceptInviteButton token={token} />
      ) : (
        <div className="flex gap-4">
          <a href={`/sign-up?token=${token}`}>Sign up</a>
          <a href={`/sign-in?token=${token}`}>Sign in</a>
        </div>
      )}
    </main>
  );
}
