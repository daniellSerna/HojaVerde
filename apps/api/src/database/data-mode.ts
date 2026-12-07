import { InternalServerErrorException } from '@nestjs/common';

export type DataMode = 'mock' | 'postgres';

export function getDataMode(): DataMode {
  const mode = process.env.DATA_MODE ?? 'postgres';
  if (mode !== 'mock' && mode !== 'postgres') {
    throw new InternalServerErrorException(
      'DATA_MODE must be either "mock" or "postgres"',
    );
  }
  if (mode === 'postgres' && !process.env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL is required when DATA_MODE=postgres. Set DATA_MODE=mock explicitly for database-free development and tests.',
    );
  }
  return mode;
}
