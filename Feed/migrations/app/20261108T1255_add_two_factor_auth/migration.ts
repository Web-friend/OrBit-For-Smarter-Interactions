#!/usr/bin/env -S bun
import type { Contract as End } from '../../snapshots/4879bf00ba896b48f19ed0de52372b735db59a6a8e62d08b39f1485fd3bea45b/contract';
import endContract from '../../snapshots/4879bf00ba896b48f19ed0de52372b735db59a6a8e62d08b39f1485fd3bea45b/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/7464e4ca61348f9453e6c8bb572080ed6981409a2ddfa9639ee591264c8ac54c/contract';
import startContract from '../../snapshots/7464e4ca61348f9453e6c8bb572080ed6981409a2ddfa9639ee591264c8ac54c/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, lit, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'TwoFactorRecoveryCode',
        columns: [
          col('codeHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('twoFactorEnabledAt', 'timestamptz', {
          codecRef: { codecId: 'pg/timestamptz-string@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('twoFactorLastCounter', 'int4', {
          notNull: true,
          default: lit(-1),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('twoFactorSecret', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'TwoFactorRecoveryCode',
        constraint: 'TwoFactorRecoveryCode_userId_codeHash_key',
        columns: ['userId', 'codeHash'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'TwoFactorRecoveryCode',
        index: 'TwoFactorRecoveryCode_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'TwoFactorRecoveryCode',
        foreignKey: {
          name: 'TwoFactorRecoveryCode_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
