import * as nodemailer from 'nodemailer';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/** Anything that can deliver an email. Add a new driver here to support another provider. */
export interface MailTransport {
  readonly name: string;
  send(message: MailMessage): Promise<void>;
}

/** Development driver: writes the email to the log instead of sending it. */
export class LogMailTransport implements MailTransport {
  readonly name = 'log';
  constructor(private readonly log: (line: string) => void) {}
  async send(message: MailMessage) {
    this.log(
      `[mail:log] to=${message.to} subject="${message.subject}"\n${message.text}`,
    );
  }
}

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  from: string;
}

export class SmtpMailTransport implements MailTransport {
  readonly name = 'smtp';
  private readonly transporter: nodemailer.Transporter;

  constructor(private readonly config: SmtpConfig) {
    this.transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: config.user ? { user: config.user, pass: config.pass } : undefined,
    });
  }

  async send(message: MailMessage) {
    await this.transporter.sendMail({ from: this.config.from, ...message });
  }
}
