var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Injectable, ServiceUnavailableException, UnauthorizedException, } from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
let AdminGuard = class AdminGuard {
    canActivate(context) {
        const configuredToken = process.env.ADMIN_API_TOKEN;
        if (!configuredToken) {
            throw new ServiceUnavailableException('Administrator access is not configured');
        }
        const request = context.switchToHttp().getRequest();
        const providedToken = request.header('x-admin-token');
        if (!providedToken || !this.tokensMatch(providedToken, configuredToken)) {
            throw new UnauthorizedException('Administrator token is invalid');
        }
        return true;
    }
    tokensMatch(providedToken, configuredToken) {
        const provided = Buffer.from(providedToken);
        const configured = Buffer.from(configuredToken);
        return (provided.length === configured.length &&
            timingSafeEqual(provided, configured));
    }
};
AdminGuard = __decorate([
    Injectable()
], AdminGuard);
export { AdminGuard };
//# sourceMappingURL=admin.guard.js.map