import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { verifyToken, type TokenClaims } from './token.js';
import { AuthService } from './auth.service.js';

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: TokenClaims }>();
    const authorization = request.header('authorization');
    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Bearer token is required');
    }
    const claims = verifyToken(authorization.slice(7));
    const profile = await this.authService.currentUser(claims.sub, claims.role);
    request.user = { ...claims, role: profile.role };
    return true;
  }
}
