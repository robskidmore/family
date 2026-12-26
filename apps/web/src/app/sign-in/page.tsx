import { Suspense } from "react";

import { smtpEnabled } from "~/server/mailer";
import { SignInForm } from "./sign-in-form";

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm smtpEnabled={smtpEnabled} />
    </Suspense>
  );
}
