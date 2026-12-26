import { createSmtpMailer } from "@family/auth";

import { env } from "~/env";

const globalForMailer = globalThis as unknown as {
  mailer?: ReturnType<typeof createSmtpMailer> | null;
};

export const mailer = (globalForMailer.mailer ??= env.SMTP_HOST
  ? createSmtpMailer({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
      from: env.SMTP_FROM ?? env.SMTP_USER ?? "family@localhost",
    })
  : null);

/** Whether this instance can send mail: invites, password reset and magic links all gate on it. */
export const smtpEnabled = mailer !== null;
