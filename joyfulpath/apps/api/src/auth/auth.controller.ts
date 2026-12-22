import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Get,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

import { AuthService } from './auth.service';
import { SignInDto } from './dto/sign-in.dto';
import { RegisterDto } from './dto/register.dto';
import { Throttle } from '@nestjs/throttler';
import { MailService } from '../mail/mail.service';

// Sign-in attempts per IP per minute (AUTH_RATE_LIMIT, default 10).
const AUTH_LIMIT = Number(process.env.AUTH_RATE_LIMIT || 10);

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private mailService: MailService,
  ) {}

  @Throttle({ default: { limit: AUTH_LIMIT, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @Post('login')
  async signIn(
    @Body() signInDto: SignInDto,
    @Res({ passthrough: true }) response: any,
  ) {
    const result = await this.authService.signIn(
      signInDto.username,
      signInDto.password,
      signInDto.role,
    );

    response.cookie('ACCESS_TOKEN', result.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 2 * 60 * 60 * 1000, // 2 hours in ms
    });

    response.cookie('USER_ROLE', result.user.role, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 2 * 60 * 60 * 1000,
    });

    return result;
  }

  @Throttle({
    default: { limit: Math.max(1, Math.ceil(AUTH_LIMIT / 2)), ttl: 60000 },
  })
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Throttle({
    default: { limit: Math.max(1, Math.ceil(AUTH_LIMIT / 2)), ttl: 60000 },
  })
  @HttpCode(HttpStatus.OK)
  @Post('forgot-password')
  async forgotPassword(
    @Body('email') email: string,
    @Body('username') username: string,
  ) {
    const result = await this.authService.forgotPassword(email || username);
    if (result.token && result.email) {
      await this.mailService.sendPasswordResetEmail(
        result.email,
        result.token,
        result.name,
      );
    }
    return { message: result.message };
  }

  @Throttle({ default: { limit: AUTH_LIMIT, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @Post('reset-password')
  async resetPassword(
    @Body('token') token: string,
    @Body('password') password: string,
  ) {
    return this.authService.resetPassword(token, password);
  }

  @UseGuards(JwtAuthGuard)
  @Post('change-password')
  async changePassword(
    @Req() req: any,
    @Body('password') password: string,
    @Body('currentPassword') currentPassword: string,
    @Res({ passthrough: true }) response: any,
  ) {
    const newToken = await this.authService.changePassword(
      req.user.userId,
      password,
      currentPassword,
    );

    response.cookie('ACCESS_TOKEN', newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 2 * 60 * 60 * 1000,
    });

    response.cookie('USER_ROLE', req.user.role, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 2 * 60 * 60 * 1000,
    });

    // Mobile clients keep the token themselves (no cookies), so return it too.
    return { message: 'Password successfully updated', access_token: newToken };
  }

  @UseGuards(JwtAuthGuard)
  @Get('refresh')
  async refresh(@Req() req: any, @Res({ passthrough: true }) response: any) {
    const newToken = await this.authService.refreshToken(req.user.userId);

    response.cookie('ACCESS_TOKEN', newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 2 * 60 * 60 * 1000,
    });

    response.cookie('USER_ROLE', req.user.role, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 2 * 60 * 60 * 1000,
    });

    return { success: true, access_token: newToken };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Res({ passthrough: true }) response: any) {
    response.cookie('ACCESS_TOKEN', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });

    response.cookie('USER_ROLE', '', {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });

    return { success: true, message: 'Logged out successfully' };
  }
}
