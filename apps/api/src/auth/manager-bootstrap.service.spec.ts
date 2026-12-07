import { randomUUID } from 'node:crypto';
import {
  bootstrapFirstManager,
  ManagerBootstrapConflictError,
  type FirstManagerRecord,
  type ManagerBootstrapStore,
} from './manager-bootstrap.service.js';
import { verifyPassword } from './password.js';

process.env.DATA_MODE = 'mock';

describe('first-manager bootstrap', () => {
  it('creates a manager only when there are no existing staff accounts', async () => {
    let existingStaffCount = 0;
    let saved: FirstManagerRecord | undefined;
    const store: ManagerBootstrapStore = {
      async createFirstManager(input) {
        if (existingStaffCount > 0) throw new ManagerBootstrapConflictError();
        saved = input;
        existingStaffCount += 1;
      },
    };
    const password = randomUUID() + 'A1';

    await bootstrapFirstManager(store, {
      username: `manager-${randomUUID().slice(0, 8)}`,
      displayName: 'Local First Manager',
      password,
    });

    expect(saved).toBeDefined();
    expect(saved?.passwordHash).not.toBe(password);
    expect(await verifyPassword(password, saved!.passwordHash)).toBe(true);
    await expect(bootstrapFirstManager(store, {
      username: 'second-manager',
      displayName: 'Second Manager',
      password,
    })).rejects.toThrow(ManagerBootstrapConflictError);
    expect(existingStaffCount).toBe(1);
  });
});
