import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import {
  createStaffInputSchema, updateStaffInputSchema,
  type CreateStaffInput, type UpdateStaffInput,
} from '@hojaverde/contracts';
import { AccessTokenGuard } from '../auth/access-token.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { StaffService } from './staff.service.js';

@Controller('staff')
@UseGuards(AccessTokenGuard, RolesGuard)
@Roles('manager')
export class StaffController {
  constructor(private readonly staffService: StaffService) {}
  @Get() list() { return this.staffService.list(); }
  @Post() create(@Body(new ZodValidationPipe(createStaffInputSchema)) body: CreateStaffInput) {
    return this.staffService.create(body);
  }
  @Patch(':id') update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(updateStaffInputSchema)) body: UpdateStaffInput,
  ) { return this.staffService.update(id, body); }
}
