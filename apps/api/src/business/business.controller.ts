import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import {
  updateBusinessSettingsSchema, type UpdateBusinessSettingsInput,
} from '@hojaverde/contracts';
import { AccessTokenGuard } from '../auth/access-token.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { BUSINESS_REPOSITORY, type BusinessRepository } from './business.repository.js';
import { Inject } from '@nestjs/common';

@Controller('business')
export class BusinessController {
  constructor(@Inject(BUSINESS_REPOSITORY) private readonly repository: BusinessRepository) {}
  @Get('public') getPublic() { return this.repository.get(); }
  @Patch('admin')
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('manager')
  update(
    @Body(new ZodValidationPipe(updateBusinessSettingsSchema)) body: UpdateBusinessSettingsInput,
  ) { return this.repository.update(body); }
}
