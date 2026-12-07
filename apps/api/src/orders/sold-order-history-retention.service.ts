import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import {
  ORDERS_REPOSITORY,
  type OrderRepository,
} from './orders.repository.js';

const retentionDurationMs = 5 * 24 * 60 * 60 * 1000;
const cleanupIntervalMs = 24 * 60 * 60 * 1000;

@Injectable()
export class SoldOrderHistoryRetentionService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(SoldOrderHistoryRetentionService.name);
  private cleanupInterval: ReturnType<typeof setInterval> | undefined;
  private cleanupInProgress = false;

  constructor(
    @Inject(ORDERS_REPOSITORY)
    private readonly repository: OrderRepository,
  ) {}

  onModuleInit() {
    this.runCleanup();
    this.cleanupInterval = setInterval(
      () => this.runCleanup(),
      cleanupIntervalMs,
    );
    this.cleanupInterval.unref();
  }

  onModuleDestroy() {
    if (this.cleanupInterval) clearInterval(this.cleanupInterval);
  }

  private runCleanup() {
    void this.cleanupExpiredItems().catch((error: unknown) => {
      this.logger.error(
        'Could not purge expired sold order items.',
        error instanceof Error ? error.stack : String(error),
      );
    });
  }

  private async cleanupExpiredItems() {
    if (this.cleanupInProgress) return;
    this.cleanupInProgress = true;
    try {
      const cutoff = new Date(Date.now() - retentionDurationMs);
      const deletedCount =
        await this.repository.purgeServedItemsBefore(cutoff);
      if (deletedCount > 0) {
        this.logger.log(
          `Removed ${deletedCount} sold order item(s) older than five days.`,
        );
      }
    } finally {
      this.cleanupInProgress = false;
    }
  }
}
