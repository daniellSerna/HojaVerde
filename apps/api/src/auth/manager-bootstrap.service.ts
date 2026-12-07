import { createStaffInputSchema } from '@hojaverde/contracts';
import { hashPassword } from './password.js';

export interface FirstManagerRecord {
  username: string;
  displayName: string;
  passwordHash: string;
}

export interface ManagerBootstrapStore {
  createFirstManager(input: FirstManagerRecord): Promise<void>;
}

export class ManagerBootstrapConflictError extends Error {
  constructor(message = 'Manager bootstrap refused: staff accounts already exist; no changes were made.') {
    super(message);
    this.name = 'ManagerBootstrapConflictError';
  }
}

export async function bootstrapFirstManager(
  store: ManagerBootstrapStore,
  input: { username: string; displayName: string; password: string },
): Promise<void> {
  const credentials = createStaffInputSchema.parse({ ...input, role: 'manager' });
  await store.createFirstManager({
    username: credentials.username,
    displayName: credentials.displayName,
    passwordHash: await hashPassword(credentials.password),
  });
}
