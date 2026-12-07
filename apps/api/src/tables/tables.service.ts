import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { diningTableSchema, diningZoneSchema } from '@hojaverde/contracts';
import { TABLES_REPOSITORY, type TablesRepository, type TableInput, type ZoneInput } from './tables.repository.js';

@Injectable()
export class TablesService {
  constructor(@Inject(TABLES_REPOSITORY) private readonly repository: TablesRepository) {}
  async list(activeOnly = true) { return (await this.repository.list(activeOnly)).map((table) => diningTableSchema.parse(table)); }
  async create(input: TableInput) {
    if (input.zoneId && !(await this.repository.listZones(true)).some((zone) => zone.id === input.zoneId)) {
      throw new ConflictException('Dining zone is not active');
    }
    return diningTableSchema.parse(await this.repository.create(input));
  }
  async update(id: string, input: Partial<TableInput>) {
    if (input.zoneId && !(await this.repository.listZones(true)).some((zone) => zone.id === input.zoneId)) {
      throw new ConflictException('Dining zone is not active');
    }
    return diningTableSchema.parse(await this.repository.update(id, input));
  }
  async remove(id: string) { return diningTableSchema.parse(await this.repository.remove(id)); }
  async listZones(activeOnly = false) { return (await this.repository.listZones(activeOnly)).map((zone) => diningZoneSchema.parse(zone)); }
  async createZone(input: ZoneInput) { return diningZoneSchema.parse(await this.repository.createZone(input)); }
  async updateZone(id: string, input: ZoneInput) { return diningZoneSchema.parse(await this.repository.updateZone(id, input)); }
  async removeZone(id: string) { return diningZoneSchema.parse(await this.repository.removeZone(id)); }
}
