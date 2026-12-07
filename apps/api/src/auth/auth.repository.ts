import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import type { StaffRole } from './types.js';

export interface AuthStaff {
  id: string;
  username: string;
  passwordHash: string;
  displayName: string;
  role: StaffRole;
  active: boolean;
}

export const AUTH_REPOSITORY = Symbol('AUTH_REPOSITORY');
export const mockStaffAccounts = new Map<string, AuthStaff>();
export interface AuthRepository {
  findByUsername(username: string): Promise<AuthStaff | null>;
  findById(id: string): Promise<AuthStaff | null>;
}

@Injectable()
export class MemoryAuthRepository implements AuthRepository {
  async findByUsername(username: string) {
    return [...mockStaffAccounts.values()].find((person) => person.username === username) ?? null;
  }
  async findById(id: string) {
    return mockStaffAccounts.get(id) ?? null;
  }
}

@Injectable()
export class PrismaAuthRepository implements AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByUsername(username: string) {
    return this.prisma.staff.findUnique({ where: { username } });
  }
  async findById(id: string) {
    return this.prisma.staff.findUnique({ where: { id } });
  }
}
