import { Injectable } from '@nestjs/common';
import {
  publicBusinessSettingsSchema, type PublicBusinessSettings, type UpdateBusinessSettingsInput,
} from '@hojaverde/contracts';
import { Prisma } from '@prisma/client';
import type { BusinessSettings as BusinessSettingsRecord } from '@prisma/client';
import { PrismaService } from '../database/prisma.service.js';

export const BUSINESS_REPOSITORY = Symbol('BUSINESS_REPOSITORY');
export interface BusinessRepository {
  get(): Promise<PublicBusinessSettings>;
  update(input: UpdateBusinessSettingsInput): Promise<PublicBusinessSettings>;
}
const blankSettings = (): PublicBusinessSettings => ({
  name: null, welcomeMessage: null, history: null, philosophy: null, address: null,
  locationUrl: null, openingHours: null, whatsappUrl: null, instagramUrl: null,
  facebookUrl: null, tiktokUrl: null,
});
function mapSettings(row: BusinessSettingsRecord | null): PublicBusinessSettings {
  if (!row) return blankSettings();
  return publicBusinessSettingsSchema.parse({
    name: row.name ?? null, welcomeMessage: row.welcomeMessage ?? null,
    history: row.history ?? null, philosophy: row.philosophy ?? null, address: row.address ?? null,
    locationUrl: row.locationUrl ?? null,
    openingHours: row.openingHours == null ? null : typeof row.openingHours === 'string'
      ? row.openingHours : JSON.stringify(row.openingHours),
    whatsappUrl: row.whatsappUrl ?? null, instagramUrl: row.instagramUrl ?? null,
    facebookUrl: row.facebookUrl ?? null, tiktokUrl: row.tiktokUrl ?? null,
  });
}

@Injectable()
export class MemoryBusinessRepository implements BusinessRepository {
  private value = blankSettings();
  async get() { return publicBusinessSettingsSchema.parse(this.value); }
  async update(input: UpdateBusinessSettingsInput) {
    this.value = publicBusinessSettingsSchema.parse({ ...this.value, ...input });
    return this.get();
  }
}

@Injectable()
export class PrismaBusinessRepository implements BusinessRepository {
  constructor(private readonly prisma: PrismaService) {}
  async get() {
    const row = await this.prisma.businessSettings.findUnique({ where: { id: 1 } });
    return mapSettings(row);
  }
  async update(input: UpdateBusinessSettingsInput) {
    const { openingHours, ...fields } = input;
    const data: Prisma.BusinessSettingsUncheckedCreateInput = {
      ...fields,
      ...(openingHours !== undefined
        ? { openingHours: openingHours === null ? Prisma.DbNull : openingHours }
        : {}),
    };
    const row = await this.prisma.businessSettings.upsert({
      where: { id: 1 }, create: { id: 1, ...data }, update: data,
    });
    return mapSettings(row);
  }
}
