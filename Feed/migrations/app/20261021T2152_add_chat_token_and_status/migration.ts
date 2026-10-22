#!/usr/bin/env -S bun
import type { Contract as End } from '../../snapshots/0292ca3c66f15da9a2713bd4b5ba4c17eec0bcd39c41ad1e379597400c40b46c/contract';
import endContract from '../../snapshots/0292ca3c66f15da9a2713bd4b5ba4c17eec0bcd39c41ad1e379597400c40b46c/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/16c30a22e1d8ced5999f4f5f7b50f71bb4d89228fdb903883207194352d8db9d/contract';
import startContract from '../../snapshots/16c30a22e1d8ced5999f4f5f7b50f71bb4d89228fdb903883207194352d8db9d/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Chat',
        column: col('requesterId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Chat',
        column: col('status', 'text', {
          notNull: true,
          default: lit('active'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Chat',
        column: col('token', 'text', {
          notNull: true,
          default: fn('(gen_random_uuid())::text'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'Chat',
        constraint: 'Chat_token_key',
        columns: ['token'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Chat',
        index: 'Chat_requesterId_idx_a5f4af92',
        columns: ['requesterId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Chat',
        foreignKey: {
          name: 'Chat_requesterId_fkey',
          columns: ['requesterId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
