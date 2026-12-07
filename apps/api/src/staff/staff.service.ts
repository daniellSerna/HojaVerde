import { Inject, Injectable } from '@nestjs/common';
import { staffSchema, type CreateStaffInput, type UpdateStaffInput } from '@hojaverde/contracts';
import { STAFF_REPOSITORY, type StaffRepository } from './staff.repository.js';

@Injectable()
export class StaffService {
  constructor(@Inject(STAFF_REPOSITORY) private readonly repository: StaffRepository) {}
  async list() { return (await this.repository.list()).map((person) => staffSchema.parse(person)); }
  async create(input: CreateStaffInput) { return staffSchema.parse(await this.repository.create(input)); }
  async update(id: string, input: UpdateStaffInput) { return staffSchema.parse(await this.repository.update(id, input)); }
}
