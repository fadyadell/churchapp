import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { MailService } from './mail.service';

async function build(env: Record<string, string>) {
  const module: TestingModule = await Test.createTestingModule({
    imports: [ConfigModule.forRoot({ ignoreEnvFile: true, load: [() => env] })],
    providers: [MailService],
  }).compile();
  return module.get<MailService>(MailService);
}

describe('MailService', () => {
  it('uses the log driver by default', async () => {
    const service = await build({});
    await expect(service.sendPasswordResetEmail('a@b.c', 'tok')).resolves.toBe(
      true,
    );
  });

  it('builds reset links from APP_URL', async () => {
    const service = await build({ APP_URL: 'https://joyful.example/' });
    expect(service.passwordResetUrl('a b')).toBe(
      'https://joyful.example/reset-password?token=a%20b',
    );
  });

  it('honours a PASSWORD_RESET_URL template', async () => {
    const service = await build({
      PASSWORD_RESET_URL: 'https://x.example/r/{token}',
    });
    expect(service.passwordResetUrl('t1')).toBe('https://x.example/r/t1');
  });

  it('requires host and sender for SMTP', async () => {
    await expect(build({ MAIL_DRIVER: 'smtp' })).rejects.toThrow(/SMTP_HOST/);
  });
});
