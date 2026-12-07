import { SetMetadata } from '@nestjs/common';
import type { StaffRole } from './types.js';

export const ROLES_KEY = 'required_roles';
export const Roles = (...roles: StaffRole[]) => SetMetadata(ROLES_KEY, roles);
