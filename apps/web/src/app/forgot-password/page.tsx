import { smtpEnabled } from "~/server/mailer";
import { ForgotPasswordForm } from "./forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <main className="container flex min-h-screen max-w-sm flex-col justify-center gap-6">
      <h1 className="text-2xl font-bold">Forgot password</h1>
      {smtpEnabled ? (
        <ForgotPasswordForm />
      ) : (
        <p className="text-muted-foreground">
          This instance has no email set up. Ask a Household Admin to reset your
          password for you.
        </p>
      )}
    </main>
  );
}
