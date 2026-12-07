import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { StaffRole } from './types.js';

export interface TokenClaims {
  sub: string;
  role: StaffRole;
  iat: number;
  exp: number;
}

function secret(): string {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) {
    throw new ServiceUnavailableException(
      'JWT_SECRET must be configured with at least 32 characters',
    );
  }
  return value;
}

function signature(input: string): string {
  return createHmac('sha256', secret()).update(input).digest('base64url');
}

export function issueToken(subject: string, role: StaffRole, now = Date.now()) {
  const issued = Math.floor(now / 1000);
  const expiresIn = 8 * 60 * 60;
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    sub: subject,
    role,
    iat: issued,
    exp: issued + expiresIn,
  })).toString('base64url');
  const content = `${header}.${payload}`;
  return { accessToken: `${content}.${signature(content)}`, expiresIn };
}

export function verifyToken(token: string, now = Date.now()): TokenClaims {
  try {
    const [header, payload, received, ...extra] = token.split('.');
    if (!header || !payload || !received || extra.length) throw new Error();
    const decodedHeader = JSON.parse(Buffer.from(header, 'base64url').toString());
    if (decodedHeader.alg !== 'HS256' || decodedHeader.typ !== 'JWT') throw new Error();
    const expected = Buffer.from(signature(`${header}.${payload}`));
    const actual = Buffer.from(received);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new Error();
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString()) as TokenClaims;
    if (
      typeof claims.sub !== 'string' ||
      !['waiter', 'cook', 'manager'].includes(claims.role) ||
      !Number.isInteger(claims.exp) ||
      claims.exp <= Math.floor(now / 1000)
    ) throw new Error();
    return claims;
  } catch {
    throw new UnauthorizedException('Bearer token is invalid or expired');
  }
}
