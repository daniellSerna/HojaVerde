import { Controller, Get } from '@nestjs/common';
import { TablesService } from './tables.service.js';

@Controller('tables/public')
export class PublicTablesController {
  constructor(private readonly tables: TablesService) {}

  @Get()
  async list() {
    return (await this.tables.list(true)).map(({ id, code }) => ({ id, code }));
  }
}
