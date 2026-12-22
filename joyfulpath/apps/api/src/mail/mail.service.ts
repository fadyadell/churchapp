import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  LogMailTransport,
  MailTransport,
  SmtpMailTransport,
} from './mail.transport';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transport: MailTransport;

  constructor(private readonly config: ConfigService) {
    this.transport = MailService.createTransport(config, this.logger);
    this.logger.log(`Mail driver: ${this.transport.name}`);
  }

  /** MAIL_DRIVER=smtp|log. Production refuses to start with the log driver unless MAIL_ALLOW_LOG=true. */
  static createTransport(config: ConfigService, logger: Logger): MailTransport {
    const driver = (config.get<string>('MAIL_DRIVER') || 'log').toLowerCase();
    if (driver === 'smtp') {
      const host = config.get<string>('SMTP_HOST');
      const from = config.get<string>('MAIL_FROM');
      if (!host || !from) {
        throw new Error('MAIL_DRIVER=smtp needs SMTP_HOST and MAIL_FROM');
      }
      const port = Number(config.get<string>('SMTP_PORT') || 587);
      return new SmtpMailTransport({
        host,
        port,
        secure:
          (config.get<string>('SMTP_SECURE') ?? String(port === 465)) ===
          'true',
        user: config.get<string>('SMTP_USER') || undefined,
        pass: config.get<string>('SMTP_PASS') || undefined,
        from,
      });
    }
    if (driver !== 'log') throw new Error(`Unknown MAIL_DRIVER "${driver}"`);
    if (
      process.env.NODE_ENV === 'production' &&
      config.get<string>('MAIL_ALLOW_LOG') !== 'true'
    ) {
      throw new Error(
        'Set MAIL_DRIVER=smtp in production (or MAIL_ALLOW_LOG=true to only log emails)',
      );
    }
    return new LogMailTransport((line) => logger.log(line));
  }

  /** Base address of the web app, used to build links in emails. */
  private appUrl() {
    return (
      this.config.get<string>('APP_URL') || 'http://localhost:3000'
    ).replace(/\/+$/, '');
  }

  passwordResetUrl(token: string) {
    const template =
      this.config.get<string>('PASSWORD_RESET_URL') ||
      `${this.appUrl()}/reset-password?token={token}`;
    return template.replace('{token}', encodeURIComponent(token));
  }

  async sendPasswordResetEmail(
    email: string,
    resetToken: string,
    name?: string,
  ) {
    const url = this.passwordResetUrl(resetToken);
    const greeting = name ? `Hi ${name},` : 'Hi,';
    const text = [
      greeting,
      '',
      'We received a request to reset your JoyfulPath password.',
      `Open this link within 15 minutes to choose a new one: ${url}`,
      '',
      'If you did not ask for this, you can ignore this email.',
      '',
      'مرحباً، وصلنا طلب لإعادة تعيين كلمة المرور. افتح الرابط خلال ١٥ دقيقة:',
      url,
    ].join('\n');
    try {
      await this.transport.send({
        to: email,
        subject: 'Reset your JoyfulPath password',
        text,
      });
      return true;
    } catch (e: any) {
      // Never reveal delivery problems to the requester; log them for the admin.
      this.logger.error(`Password reset email failed: ${e?.message || e}`);
      return false;
    }
  }
}
