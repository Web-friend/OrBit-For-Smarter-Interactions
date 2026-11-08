#!/usr/bin/env -S bun
import type { Contract as Start } from '../../snapshots/16860396ed79954b9e0599fe2310864b2258a2ceed3e42356cfe3020cca9113a/contract';
import startContract from '../../snapshots/16860396ed79954b9e0599fe2310864b2258a2ceed3e42356cfe3020cca9113a/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/d76785bd93c790ca68faba20445ff6b9b8fcb77eb0563e4759c4599fa1f061b2/contract';
import endContract from '../../snapshots/d76785bd93c790ca68faba20445ff6b9b8fcb77eb0563e4759c4599fa1f061b2/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, lit, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropCheckConstraint({
        schema: 'public',
        table: 'ProfileImage',
        constraint: 'profile_image_media_type_74fcf4aa',
      }),
      this.createTable({
        schema: 'public',
        table: 'CommunityModerationPolicy',
        columns: [
          col('communityId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('enabled', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('mode', 'text', {
            notNull: true,
            default: lit('review'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('rulesText', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CommunityModerationPolicy',
        constraint: 'CommunityModerationPolicy_communityId_key',
        columns: ['communityId'],
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'ProfileImage',
        constraint: 'profile_image_media_type_e0c1fdde',
        expression: "\"mediaType\" IN ('image/jpeg', 'image/png', 'image/webp')",
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CommunityModerationPolicy',
        foreignKey: {
          name: 'CommunityModerationPolicy_communityId_fkey',
          columns: ['communityId'],
          references: { schema: 'public', table: 'Community', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
