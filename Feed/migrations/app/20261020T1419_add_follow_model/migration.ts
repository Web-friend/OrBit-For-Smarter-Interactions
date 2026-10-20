#!/usr/bin/env -S bun
import type { Contract as End } from '../../snapshots/7612c7f7f85ea7d5de421a88cc9a967754b5c1b2dfe2eea620afe0709dfea324/contract';
import endContract from '../../snapshots/7612c7f7f85ea7d5de421a88cc9a967754b5c1b2dfe2eea620afe0709dfea324/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/9a3bd8237e5806fdcea08015925b0c151611308f2f72023f19df8db7a7b52bd8/contract';
import startContract from '../../snapshots/9a3bd8237e5806fdcea08015925b0c151611308f2f72023f19df8db7a7b52bd8/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'Follow',
        columns: [
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('followerId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('followingId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Follow',
        constraint: 'Follow_followerId_followingId_key',
        columns: ['followerId', 'followingId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Follow',
        index: 'Follow_followerId_idx_2aa6c62d',
        columns: ['followerId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Follow',
        index: 'Follow_followingId_idx_1cf16645',
        columns: ['followingId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Follow',
        foreignKey: {
          name: 'Follow_followerId_fkey',
          columns: ['followerId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Follow',
        foreignKey: {
          name: 'Follow_followingId_fkey',
          columns: ['followingId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
