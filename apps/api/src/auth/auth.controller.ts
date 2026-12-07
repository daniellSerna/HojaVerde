import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { loginInputSchema, type LoginInput } from '@hojaverde/contracts';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { AccessTokenGuard } from './access-token.guard.js';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  login(@Body(new ZodValidationPipe(loginInputSchema)) body: LoginInput) {
    return this.authService.login(body);
  }

  @Get('me')
  @UseGuards(AccessTokenGuard)
  me(@Req() request: Request & { user: { sub: string; role: 'waiter' | 'cook' | 'manager' } }) {
    return this.authService.currentUser(request.user.sub, request.user.role);
  }
}
