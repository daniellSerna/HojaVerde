import {
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { AdminGuard } from './admin.guard.js';

describe('AdminGuard', () => {
  const guard = new AdminGuard();
  const context = (token?: string) =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({
          header: (name: string) =>
            name === 'x-admin-token' ? token : undefined,
        }),
      }),
    }) as never;

  afterEach(() => {
    delete process.env.ADMIN_API_TOKEN;
  });

  it('fails closed when the admin token is not configured', () => {
    expect(() => guard.canActivate(context('anything'))).toThrow(
      ServiceUnavailableException,
    );
  });

  it('accepts only the configured admin token', () => {
    process.env.ADMIN_API_TOKEN = 'local-test-token';

    expect(guard.canActivate(context('local-test-token'))).toBe(true);
    expect(() => guard.canActivate(context('wrong-token'))).toThrow(
      UnauthorizedException,
    );
    expect(() => guard.canActivate(context())).toThrow(UnauthorizedException);
  });
});
