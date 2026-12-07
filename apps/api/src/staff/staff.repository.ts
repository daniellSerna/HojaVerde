import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { staffSchema, type CreateStaffInput, type Staff, type UpdateStaffInput } from '@hojaverde/contracts';
import type { Staff as StaffRecord } from '@prisma/client';
import { PrismaService } from '../database/prisma.service.js';
import { hashPassword } from '../auth/password.js';
import { mockStaffAccounts } from '../auth/auth.repository.js';
import type { StaffRole } from '../auth/types.js';

export const STAFF_REPOSITORY = Symbol('STAFF_REPOSITORY');
export interface StaffRepository {
  list(): Promise<Staff[]>;
  create(input: CreateStaffInput): Promise<Staff>;
  update(id: string, input: UpdateStaffInput): Promise<Staff>;
}
type StaffData = { id: string; username: string; displayName: string; role: StaffRole; active: boolean };
function publicStaff(record: StaffData | StaffRecord): Staff {
  return staffSchema.parse({
    id: record.id, username: record.username, displayName: record.displayName,
    role: record.role, active: record.active,
  });
}

@Injectable()
export class MemoryStaffRepository implements StaffRepository {
  async list() { return [...mockStaffAccounts.values()].map(publicStaff); }
  async create(input: CreateStaffInput) {
    if ([...mockStaffAccounts.values()].some((record) => record.username === input.username)) {
      throw new ConflictException('Username is already in use');
    }
    const record = { id: randomUUID(), username: input.username, displayName: input.displayName,
      role: input.role, passwordHash: await hashPassword(input.password), active: true };
    mockStaffAccounts.set(record.id, record);
    return publicStaff(record);
  }
  async update(id: string, input: UpdateStaffInput) {
    const record = mockStaffAccounts.get(id);
    if (!record) throw new NotFoundException('Staff account not found');
    const { password, ...details } = input;
    const updated = { ...record, ...details, ...(password ? { passwordHash: await hashPassword(password) } : {}) };
    mockStaffAccounts.set(id, updated);
    return publicStaff(updated);
  }
}

@Injectable()
export class PrismaStaffRepository implements StaffRepository {
  constructor(private readonly prisma: PrismaService) {}
  async list() {
    return (await this.prisma.staff.findMany({
      orderBy: [{ displayName: 'asc' }, { username: 'asc' }],
    })).map(publicStaff);
  }
  async create(input: CreateStaffInput) {
    try {
      const { password, ...details } = input;
      return publicStaff(await this.prisma.staff.create({
        data: { ...details, passwordHash: await hashPassword(password) },
      }));
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') throw new ConflictException('Username is already in use');
      throw error;
    }
  }
  async update(id: string, input: UpdateStaffInput) {
    try {
      const { password, ...details } = input;
      return publicStaff(await this.prisma.staff.update({
        where: { id },
        data: { ...details, ...(password ? { passwordHash: await hashPassword(password) } : {}) },
      }));
    } catch (error) {
      if ((error as { code?: string }).code === 'P2025') throw new NotFoundException('Staff account not found');
      throw error;
    }
  }
}
