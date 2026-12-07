import { NestFactory } from '@nestjs/core';
import { ServiceExceptionFilter } from './common/service-exception.filter.js';

async function bootstrap() {
  try {
    process.loadEnvFile();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters');
  }
  const { AppModule, ObserveInstrument } = await import('./app.module.js');
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  app.useGlobalFilters(new ServiceExceptionFilter());
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
