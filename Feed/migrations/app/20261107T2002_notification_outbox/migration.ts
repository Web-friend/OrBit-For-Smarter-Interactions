#!/usr/bin/env -S bun
import type { Contract as Start } from '../../snapshots/6fe1fcae2702471cc44a7156286f5ccc754b6417a4c44f78e2b166f6c154429f/contract';
import startContract from '../../snapshots/6fe1fcae2702471cc44a7156286f5ccc754b6417a4c44f78e2b166f6c154429f/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/7464e4ca61348f9453e6c8bb572080ed6981409a2ddfa9639ee591264c8ac54c/contract';
import endContract from '../../snapshots/7464e4ca61348f9453e6c8bb572080ed6981409a2ddfa9639ee591264c8ac54c/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'NotificationOutbox',
        columns: [
          col('aggregateId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('aggregateType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('eventType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('payload', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'NotificationOutbox',
        index: 'NotificationOutbox_createdAt_idx_9575dbd7',
        columns: ['createdAt'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
