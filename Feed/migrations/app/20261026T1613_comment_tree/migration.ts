#!/usr/bin/env -S bun
import type { Contract as Start } from '../../snapshots/275c23fb8813c68f24f34be43034a4eda3a300c24a55bd9e2a4bc2fc239fba87/contract';
import startContract from '../../snapshots/275c23fb8813c68f24f34be43034a4eda3a300c24a55bd9e2a4bc2fc239fba87/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/a8c2f57da220291e1633007c5c5904e8a5e66b1a11de4c27a7721742f6c816f1/contract';
import endContract from '../../snapshots/a8c2f57da220291e1633007c5c5904e8a5e66b1a11de4c27a7721742f6c816f1/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Comment',
        column: col('depth', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Comment',
        column: col('path', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Comment',
        column: col('rootId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.createIndex({
        schema: 'public',
        table: 'Comment',
        index: 'Comment_path_idx_a72f861c',
        columns: ['path'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Comment',
        index: 'Comment_postId_depth_idx_cc11d3c3',
        columns: ['postId', 'depth'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Comment',
        index: 'Comment_rootId_idx_d68d7552',
        columns: ['rootId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Comment',
        foreignKey: {
          name: 'Comment_rootId_fkey',
          columns: ['rootId'],
          references: { schema: 'public', table: 'Comment', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
