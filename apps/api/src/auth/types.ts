import { z } from 'zod';
import { staffRoleSchema } from '@hojaverde/contracts';

export type StaffRole = z.infer<typeof staffRoleSchema>;
