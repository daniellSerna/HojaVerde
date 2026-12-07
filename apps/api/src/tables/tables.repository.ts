import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { diningTableSchema, diningZoneSchema, type DiningTable, type DiningZone } from '@hojaverde/contracts';
import type { DiningTable as DiningTableRecord, DiningZone as DiningZoneRecord } from '@prisma/client';
import { PrismaService } from '../database/prisma.service.js';
import { hasPrismaErrorCode } from '../database/prisma-errors.js';

export interface TableInput { code: string; zoneId?: string | null; capacity?: number | null }
export interface ZoneInput { name: string }
export const TABLES_REPOSITORY = Symbol('TABLES_REPOSITORY');
export interface TablesRepository {
  list(activeOnly?: boolean): Promise<DiningTable[]>;
  create(input: TableInput): Promise<DiningTable>;
  update(id: string, input: Partial<TableInput>): Promise<DiningTable>;
  remove(id: string): Promise<DiningTable>;
  listZones(activeOnly?: boolean): Promise<DiningZone[]>;
  createZone(input: ZoneInput): Promise<DiningZone>;
  updateZone(id: string, input: ZoneInput): Promise<DiningZone>;
  removeZone(id: string): Promise<DiningZone>;
}
type TableRecord = Pick<DiningTableRecord, 'id' | 'code' | 'zoneId' | 'capacity' | 'deletedAt'>;
type ZoneRecord = Pick<DiningZoneRecord, 'id' | 'name' | 'deletedAt'>;
const mapTable = (row: TableRecord) => diningTableSchema.parse({
  id: row.id, code: row.code, zoneId: row.zoneId ?? null, capacity: row.capacity ?? null,
  deletedAt: row.deletedAt?.toISOString() ?? null,
});
const mapZone = (row: ZoneRecord) => diningZoneSchema.parse({
  id: row.id, name: row.name, deletedAt: row.deletedAt?.toISOString() ?? null,
});

@Injectable()
export class MemoryTablesRepository implements TablesRepository {
  private readonly tables = new Map<string, TableRecord>();
  private readonly zones = new Map<string, ZoneRecord>();

  constructor() {
    for (let number = 1; number <= 12; number += 1) {
      const row = {
        id: randomUUID(),
        code: `Mesa ${number}`,
        zoneId: null,
        capacity: 4,
        deletedAt: null,
      };
      this.tables.set(row.id, row);
    }
  }

  async list(activeOnly = true) {
    return [...this.tables.values()].filter((row) => !activeOnly || row.deletedAt === null).map(mapTable);
  }
  async create(input: TableInput) {
    if ([...this.tables.values()].some((table) => table.code === input.code)) {
      throw new ConflictException('Table code is already in use');
    }
    const row = { id: randomUUID(), ...input, zoneId: input.zoneId ?? null, capacity: input.capacity ?? null, deletedAt: null };
    this.tables.set(row.id, row); return mapTable(row);
  }
  async update(id: string, input: Partial<TableInput>) {
    const row = this.tables.get(id); if (!row || row.deletedAt) throw new NotFoundException('Table not found');
    if (input.code && [...this.tables.values()].some((table) => table.id !== id && table.code === input.code)) {
      throw new ConflictException('Table code is already in use');
    }
    const updated = { ...row, ...input }; this.tables.set(id, updated); return mapTable(updated);
  }
  async remove(id: string) {
    const row = this.tables.get(id); if (!row || row.deletedAt) throw new NotFoundException('Table not found');
    row.deletedAt = new Date(); this.tables.set(id, row); return mapTable(row);
  }
  async listZones(activeOnly = false) {
    return [...this.zones.values()].filter((row) => !activeOnly || row.deletedAt === null).map(mapZone);
  }
  async createZone(input: ZoneInput) {
    if ([...this.zones.values()].some((zone) => zone.name === input.name)) {
      throw new ConflictException('Dining zone name is already in use');
    }
    const row = { id: randomUUID(), ...input, deletedAt: null };
    this.zones.set(row.id, row); return mapZone(row);
  }
  async updateZone(id: string, input: ZoneInput) {
    const row = this.zones.get(id); if (!row || row.deletedAt) throw new NotFoundException('Dining zone not found');
    if ([...this.zones.values()].some((zone) => zone.id !== id && zone.name === input.name)) {
      throw new ConflictException('Dining zone name is already in use');
    }
    const updated = { ...row, ...input }; this.zones.set(id, updated); return mapZone(updated);
  }
  async removeZone(id: string) {
    const row = this.zones.get(id); if (!row || row.deletedAt) throw new NotFoundException('Dining zone not found');
    row.deletedAt = new Date(); this.zones.set(id, row); return mapZone(row);
  }
}

@Injectable()
export class PrismaTablesRepository implements TablesRepository {
  constructor(private readonly prisma: PrismaService) {}
  async list(activeOnly = true) {
    return (await this.prisma.diningTable.findMany({ where: activeOnly ? { active: true, deletedAt: null } : undefined, orderBy: { code: 'asc' } })).map(mapTable);
  }
  async create(input: TableInput) {
    try { return mapTable(await this.prisma.diningTable.create({ data: input })); }
    catch (error) { if (hasPrismaErrorCode(error, 'P2002')) throw new ConflictException('Table code is already in use'); throw error; }
  }
  async update(id: string, input: Partial<TableInput>) {
    try { return mapTable(await this.prisma.diningTable.update({ where: { id }, data: input })); }
    catch (error) {
      if (hasPrismaErrorCode(error, 'P2002')) throw new ConflictException('Table code is already in use');
      if (hasPrismaErrorCode(error, 'P2025')) throw new NotFoundException('Table not found');
      throw error;
    }
  }
  async remove(id: string) {
    try { return mapTable(await this.prisma.diningTable.update({ where: { id }, data: { active: false, deletedAt: new Date() } })); }
    catch (error) { if (hasPrismaErrorCode(error, 'P2025')) throw new NotFoundException('Table not found'); throw error; }
  }
  async listZones(activeOnly = false) {
    return (await this.prisma.diningZone.findMany({ where: activeOnly ? { active: true, deletedAt: null } : undefined, orderBy: { name: 'asc' } })).map(mapZone);
  }
  async createZone(input: ZoneInput) {
    try { return mapZone(await this.prisma.diningZone.create({ data: input })); }
    catch (error) { if (hasPrismaErrorCode(error, 'P2002')) throw new ConflictException('Dining zone name is already in use'); throw error; }
  }
  async updateZone(id: string, input: ZoneInput) {
    try { return mapZone(await this.prisma.diningZone.update({ where: { id }, data: input })); }
    catch (error) {
      if (hasPrismaErrorCode(error, 'P2002')) throw new ConflictException('Dining zone name is already in use');
      if (hasPrismaErrorCode(error, 'P2025')) throw new NotFoundException('Dining zone not found');
      throw error;
    }
  }
  async removeZone(id: string) {
    try { return mapZone(await this.prisma.diningZone.update({ where: { id }, data: { active: false, deletedAt: new Date() } })); }
    catch (error) { if (hasPrismaErrorCode(error, 'P2025')) throw new NotFoundException('Dining zone not found'); throw error; }
  }
}
