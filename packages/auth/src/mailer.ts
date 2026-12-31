import nodemailer from "nodemailer";

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface Mailer {
  sendMail(message: MailMessage): Promise<void>;
}

export interface SmtpConfig {
  host: string;
  port: number;
  user?: string;
  pass?: string;
  from: string;
}

/** The self-hoster's SMTP server. Absent entirely when SMTP isn't configured. */
export function createSmtpMailer(config: SmtpConfig): Mailer {
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: config.user ? { user: config.user, pass: config.pass } : undefined,
  });

  return {
    async sendMail({ to, subject, text }) {
      await transporter.sendMail({ from: config.from, to, subject, text });
    },
  };
}

/** Records mail instead of sending it, so tests never touch a real server. */
export function createTestMailer() {
  const sent: MailMessage[] = [];
  const mailer: Mailer = {
    sendMail(message) {
      sent.push(message);
      return Promise.resolve();
    },
  };
  return { mailer, sent };
}
