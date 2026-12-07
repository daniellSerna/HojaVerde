import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { idSchema } from '@hojaverde/contracts';
import { AccessTokenGuard } from '../auth/access-token.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { TablesService } from './tables.service.js';

const tableCreate = z.object({
  code: z.string().trim().min(1).max(80),
  zoneId: idSchema.nullable().optional(),
  capacity: z.number().int().positive().nullable().optional(),
}).strict();
const tableUpdate = tableCreate.partial().strict().refine((value) => Object.keys(value).length > 0);
const zoneInput = z.object({ name: z.string().trim().min(1).max(120) }).strict();
const zoneUpdate = zoneInput.partial().strict().refine((value) => Object.keys(value).length > 0);

@Controller('tables')
@UseGuards(AccessTokenGuard, RolesGuard)
export class TablesController {
  constructor(private readonly tables: TablesService) {}

  @Get()
  @Roles('waiter', 'manager')
  list() { return this.tables.list(true); }

  @Get('admin/zones')
  @Roles('manager')
  listZones() { return this.tables.listZones(false); }

  @Post('admin/zones')
  @Roles('manager')
  createZone(@Body(new ZodValidationPipe(zoneInput)) body: z.infer<typeof zoneInput>) { return this.tables.createZone(body); }

  @Patch('admin/zones/:id')
  @Roles('manager')
  updateZone(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(zoneUpdate)) body: z.infer<typeof zoneUpdate>,
  ) { return this.tables.updateZone(id, body as { name: string }); }

  @Delete('admin/zones/:id')
  @Roles('manager')
  removeZone(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) { return this.tables.removeZone(id); }

  @Get('admin')
  @Roles('manager')
  listAdmin() { return this.tables.list(false); }

  @Post('admin')
  @Roles('manager')
  create(@Body(new ZodValidationPipe(tableCreate)) body: z.infer<typeof tableCreate>) { return this.tables.create(body); }

  @Patch('admin/:id')
  @Roles('manager')
  update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(tableUpdate)) body: z.infer<typeof tableUpdate>,
  ) { return this.tables.update(id, body); }

  @Delete('admin/:id')
  @Roles('manager')
  remove(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) { return this.tables.remove(id); }
}
