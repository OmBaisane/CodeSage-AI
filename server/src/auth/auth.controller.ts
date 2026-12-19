import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';
import { Public } from './public.decorator.js';
import { AuthService } from './auth.service.js';
import {
  changePasswordSchema,
  deleteAccountSchema,
  loginSchema,
  registerSchema,
  updateNameSchema,
  type UpdateNameInput,
  type ChangePasswordInput,
  type DeleteAccountInput,
  type LoginInput,
  type RegisterInput,
} from './auth.schemas.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import type { AuthenticatedRequest } from './auth.guard.js';

const SESSION_COOKIE = 'codesage_session';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  private getSessionCookieOptions(): CookieOptions {
    const isProduction =
      this.config.getOrThrow<string>('NODE_ENV') === 'production';

    return {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'none' : 'lax',
      path: '/',
    };
  }

  private setSessionCookie(
    response: Response,
    token: string,
    expiresAt: Date,
  ): void {
    response.cookie(SESSION_COOKIE, token, {
      ...this.getSessionCookieOptions(),
      expires: expiresAt,
    });
  }

  private clearSessionCookie(response: Response): void {
    response.clearCookie(SESSION_COOKIE, this.getSessionCookieOptions());
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  async register(
    @Body(new ZodValidationPipe(registerSchema)) input: RegisterInput,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.register(input);

    this.setSessionCookie(response, result.token, result.expiresAt);

    return { user: result.user };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body(new ZodValidationPipe(loginSchema)) input: LoginInput,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.login(input);

    this.setSessionCookie(response, result.token, result.expiresAt);

    return { user: result.user };
  }

  @Get('me')
  getCurrentUser(@Req() request: AuthenticatedRequest) {
    return { user: request.user };
  }

  @Patch('name')
  @HttpCode(HttpStatus.OK)
  async updateName(
    @Req() request: AuthenticatedRequest,
    @Body(new ZodValidationPipe(updateNameSchema))
    input: UpdateNameInput,
  ) {
    const user = await this.authService.updateName(request.user.id, input);

    return { user };
  }
  @Patch('password')
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @Req() request: AuthenticatedRequest,
    @Body(new ZodValidationPipe(changePasswordSchema))
    input: ChangePasswordInput,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.changePassword(
      request.user.id,
      input,
    );

    this.setSessionCookie(response, result.token, result.expiresAt);

    return { message: 'Password changed successfully.' };
  }

  @Delete('account')
  @HttpCode(HttpStatus.OK)
  async deleteAccount(
    @Req() request: AuthenticatedRequest,
    @Body(new ZodValidationPipe(deleteAccountSchema))
    input: DeleteAccountInput,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.authService.deleteAccount(request.user.id, input);

    this.clearSessionCookie(response);

    return { message: 'Account deleted successfully.' };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token = request.cookies?.[SESSION_COOKIE];

    if (typeof token === 'string') {
      await this.authService.logout(token);
    }

    this.clearSessionCookie(response);

    return { message: 'Logged out successfully.' };
  }
}
