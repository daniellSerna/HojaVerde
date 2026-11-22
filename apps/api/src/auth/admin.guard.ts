import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const configuredToken = process.env.ADMIN_API_TOKEN;
    if (!configuredToken) {
      throw new ServiceUnavailableException(
        'Administrator access is not configured',
      );
    }

    const request = context.switchToHttp().getRequest<Request>();
    const providedToken = request.header('x-admin-token');
    if (!providedToken || !this.tokensMatch(providedToken, configuredToken)) {
      throw new UnauthorizedException('Administrator token is invalid');
    }

    return true;
  }

  private tokensMatch(providedToken: string, configuredToken: string): boolean {
    const provided = Buffer.from(providedToken);
    const configured = Buffer.from(configuredToken);
    return (
      provided.length === configured.length &&
      timingSafeEqual(provided, configured)
    );
  }
}
