import { Prisma, PrismaClient } from '@prisma/client';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { hasPrismaErrorCode } from '../database/prisma-errors.js';
import {
  bootstrapFirstManager,
  ManagerBootstrapConflictError,
  type FirstManagerRecord,
  type ManagerBootstrapStore,
} from './manager-bootstrap.service.js';

class PrismaManagerBootstrapStore implements ManagerBootstrapStore {
  constructor(private readonly prisma: PrismaClient) {}

  async createFirstManager(input: FirstManagerRecord): Promise<void> {
    try {
      await this.prisma.$transaction(async (transaction) => {
        if (await transaction.staff.count() > 0) {
          throw new ManagerBootstrapConflictError();
        }
        await transaction.staff.create({
          data: { ...input, role: 'manager', active: true },
          select: { id: true },
        });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (hasPrismaErrorCode(error, 'P2002') || hasPrismaErrorCode(error, 'P2034')) {
        throw new ManagerBootstrapConflictError(
          'Manager bootstrap lost a concurrent initialization race; no existing account was changed.',
        );
      }
      throw error;
    }
  }
}

async function loadLocalEnvironment(): Promise<void> {
  try {
    process.loadEnvFile();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
}

async function run(): Promise<void> {
  await loadLocalEnvironment();
  if (process.env.BOOTSTRAP_MANAGER_CONFIRM !== 'YES') {
    throw new Error('Set BOOTSTRAP_MANAGER_CONFIRM=YES to explicitly enable this one-time command.');
  }
  if (process.env.DATA_MODE !== 'postgres') {
    throw new Error('Manager bootstrap requires DATA_MODE=postgres.');
  }
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required for manager bootstrap.');
  }
  const { BOOTSTRAP_MANAGER_USERNAME, BOOTSTRAP_MANAGER_DISPLAY_NAME, BOOTSTRAP_MANAGER_PASSWORD } = process.env;
  if (!BOOTSTRAP_MANAGER_USERNAME || !BOOTSTRAP_MANAGER_DISPLAY_NAME || !BOOTSTRAP_MANAGER_PASSWORD) {
    throw new Error('Set BOOTSTRAP_MANAGER_USERNAME, BOOTSTRAP_MANAGER_DISPLAY_NAME, and BOOTSTRAP_MANAGER_PASSWORD locally.');
  }

  const prisma = new PrismaClient();
  try {
    await bootstrapFirstManager(new PrismaManagerBootstrapStore(prisma), {
      username: BOOTSTRAP_MANAGER_USERNAME,
      displayName: BOOTSTRAP_MANAGER_DISPLAY_NAME,
      password: BOOTSTRAP_MANAGER_PASSWORD,
    });
    console.info(`Bootstrapped the first manager account "${BOOTSTRAP_MANAGER_USERNAME}". Remove its bootstrap credentials from the local environment.`);
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Manager bootstrap failed.');
    process.exitCode = 1;
  });
}
