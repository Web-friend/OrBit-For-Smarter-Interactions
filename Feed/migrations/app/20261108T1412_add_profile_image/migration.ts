#!/usr/bin/env -S bun
import type { Contract as End } from '../../snapshots/16860396ed79954b9e0599fe2310864b2258a2ceed3e42356cfe3020cca9113a/contract';
import endContract from '../../snapshots/16860396ed79954b9e0599fe2310864b2258a2ceed3e42356cfe3020cca9113a/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/4879bf00ba896b48f19ed0de52372b735db59a6a8e62d08b39f1485fd3bea45b/contract';
import startContract from '../../snapshots/4879bf00ba896b48f19ed0de52372b735db59a6a8e62d08b39f1485fd3bea45b/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  primaryKey,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'ProfileImage',
        columns: [
          col('data', 'bytea', { notNull: true, codecRef: { codecId: 'pg/bytea@1' } }),
          col('mediaType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['userId']),
          checkExpression('profile_image_max_bytes_d9c64539', 'octet_length(data) <= 5000000'),
          checkExpression(
            'profile_image_media_type_74fcf4aa',
            '"mediaType" IN (\'image/jpeg\', \'image/png\', \'image/webp\')',
          ),
        ],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ProfileImage',
        foreignKey: {
          name: 'ProfileImage_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
