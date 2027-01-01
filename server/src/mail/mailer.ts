import { createTransport } from "nodemailer";
import type { MailConfig } from "../config.ts";

export interface Mail {
  /** A bare address, already checked. */
  to: string;
  subject: string;
  text: string;
}

export interface Mailer {
  send(mail: Mail): Promise<void>;
}

export function smtpMailer({ host, port, user, password, from }: MailConfig): Mailer {
  const transport = createTransport({
    host,
    port,
    // Port 465 is encrypted from the start; the others must switch to encryption before anything is said.
    secure: port === 465,
    requireTLS: true,
    auth: { user, pass: password },
    connectionTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return {
    async send({ to, subject, text }) {
      await transport.sendMail({ from, to: { name: "", address: to }, subject, text });
    },
  };
}
