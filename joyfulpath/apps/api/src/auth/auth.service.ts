import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash } from 'crypto';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { assertStrongEnough } from '../common/security/passwords';
import { RegisterDto } from './dto/register.dto';
import { SettingsService } from '../settings/settings.service';

const INVALID = 'Invalid credentials';
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', 10);

/** Short fingerprint of the current password hash. Reset links stop working once the password changes. */
function passwordFingerprint(passwordHash: string) {
  return createHash('sha256').update(passwordHash).digest('hex').slice(0, 16);
}

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private prisma: PrismaService,
    private settings: SettingsService,
  ) {}

  async signIn(username: string, pass: string, role: string): Promise<any> {
    const user = await this.usersService.findByUsernameOrEmail(username);
    if (!user) {
      // Spend comparable time so response timing doesn't reveal whether the user exists.
      await bcrypt.compare(pass, DUMMY_HASH);
      throw new UnauthorizedException(INVALID);
    }

    // For students, they might log in with a PIN.
    let isMatch = false;
    if (user.role === 'student' && user.pinHash) {
      isMatch = await bcrypt.compare(pass, user.pinHash);
    }
    if (!isMatch) {
      isMatch = await bcrypt.compare(pass, user.passwordHash);
    }

    // Role is checked after the password, with the same message, so it can't be used to probe usernames.
    if (!isMatch || user.role !== role)
      throw new UnauthorizedException(INVALID);
    if (!user.isActive || user.deletedAt || user.accountStatus === 'archived') {
      throw new UnauthorizedException('Account is deactivated');
    }
    if (
      !['admin', 'priest'].includes(user.role) &&
      (await this.settings.get()).maintenanceMode
    ) {
      throw new UnauthorizedException(
        'JoyfulPath is under maintenance. Please try again later.',
      );
    }
    if (user.accountStatus === 'pending') {
      throw new UnauthorizedException('Your account is waiting for approval');
    }
    if (user.accountStatus === 'rejected') {
      throw new UnauthorizedException('Your registration was not approved');
    }

    await this.prisma.user
      .update({ where: { id: user.id }, data: { lastActiveAt: new Date() } })
      .catch(() => undefined);

    return {
      access_token: await this.jwtService.signAsync(this.accessPayload(user)),
      user: {
        id: user.id,
        role: user.role,
        forcePasswordChange: user.forcePasswordChange,
        displayName: user.displayName,
      },
    };
  }

  private accessPayload(user: any) {
    return {
      sub: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      forcePasswordChange: user.forcePasswordChange,
      accountStatus: user.accountStatus,
      isProfileComplete: user.isProfileComplete,
      typ: 'access',
    };
  }

  /** Self-registration for students and parents. The account waits for an admin to approve it. */
  async register(dto: RegisterDto) {
    if (!(await this.settings.get()).allowRegistrations) {
      throw new ForbiddenException(
        'New accounts are created by the servants for now.',
      );
    }
    assertStrongEnough(dto.password);
    const username = dto.username.trim();
    const email = dto.email?.trim().toLowerCase() || null;
    const clash = await this.prisma.user.findFirst({
      where: { OR: [{ username }, ...(email ? [{ email }] : [])] },
      select: { id: true },
    });
    if (clash)
      throw new ConflictException('That username or email is already in use');

    const user = await this.prisma.user.create({
      data: {
        username,
        email,
        passwordHash: await bcrypt.hash(dto.password, 10),
        firstName: dto.firstName.trim(),
        lastName: dto.lastName.trim(),
        displayName: `${dto.firstName.trim()} ${dto.lastName.trim()}`,
        role: dto.role,
        accountStatus: 'pending',
        isActive: true,
        forcePasswordChange: false,
      },
      select: { id: true, username: true, role: true, accountStatus: true },
    });
    return {
      message:
        'Account created. An admin needs to approve it before you can sign in.',
      user,
    };
  }

  async refreshToken(userId: string): Promise<string> {
    const user = await this.usersService.findOne(userId);
    if (!user || !user.isActive || user.accountStatus !== 'active') {
      throw new UnauthorizedException('Invalid or deactivated user');
    }
    return this.jwtService.signAsync(this.accessPayload(user));
  }

  /**
   * Set a new password. Outside a forced change (one-time password), the current password
   * is required, so a borrowed session can't lock the owner out.
   */
  async changePassword(
    userId: string,
    newPass: string,
    currentPassword?: string,
  ): Promise<string> {
    assertStrongEnough(newPass);
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();
    if (!user.forcePasswordChange) {
      const ok =
        !!currentPassword &&
        (await bcrypt.compare(currentPassword, user.passwordHash));
      if (!ok)
        throw new BadRequestException('Your current password is not correct');
    }
    await this.usersService.changePassword(userId, newPass);
    return this.refreshToken(userId);
  }

  /** Looks the account up by email or username, and mails the account's own email address. */
  async forgotPassword(identifier: string): Promise<{
    message: string;
    token?: string;
    email?: string;
    name?: string;
  }> {
    const message =
      'If that account has an email address, a reset link has been sent.';
    if (!identifier || typeof identifier !== 'string') return { message };
    const user = await this.usersService.findByUsernameOrEmail(
      identifier.trim(),
    );
    if (!user || !user.email || !user.isActive) return { message };

    const token = await this.jwtService.signAsync(
      {
        sub: user.id,
        typ: 'password-reset',
        pwd: passwordFingerprint(user.passwordHash),
      },
      { expiresIn: '15m' },
    );
    return { message, token, email: user.email, name: user.firstName };
  }

  async resetPassword(
    token: string,
    newPassword: string,
  ): Promise<{ message: string }> {
    assertStrongEnough(newPassword);
    let payload: any;
    try {
      payload = await this.jwtService.verifyAsync(token);
    } catch {
      throw new UnauthorizedException(
        'Invalid or expired password reset token',
      );
    }
    if (payload?.typ !== 'password-reset') {
      throw new UnauthorizedException(
        'Invalid or expired password reset token',
      );
    }
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    // The fingerprint makes each link single-use: after a reset the hash changes and the link dies.
    if (!user || passwordFingerprint(user.passwordHash) !== payload.pwd) {
      throw new UnauthorizedException(
        'Invalid or expired password reset token',
      );
    }
    await this.usersService.changePassword(user.id, newPassword);
    return { message: 'Password has been successfully reset' };
  }
}
