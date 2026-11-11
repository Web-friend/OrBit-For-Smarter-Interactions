#!/usr/bin/env -S bun
import type { Contract as End } from '../../snapshots/884c3e0196401dd712f12d8bbfa2cb8010aa7313b7eaebeec0eb1008c9b0fd11/contract';
import endContract from '../../snapshots/884c3e0196401dd712f12d8bbfa2cb8010aa7313b7eaebeec0eb1008c9b0fd11/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/d76785bd93c790ca68faba20445ff6b9b8fcb77eb0563e4759c4599fa1f061b2/contract';
import startContract from '../../snapshots/d76785bd93c790ca68faba20445ff6b9b8fcb77eb0563e4759c4599fa1f061b2/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'CommunityPost',
        column: col('moderationConfidence', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'CommunityPost',
        column: col('moderationEvaluatedAt', 'timestamptz', {
          codecRef: { codecId: 'pg/timestamptz-string@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'CommunityPost',
        column: col('moderationLabel', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'CommunityPost',
        column: col('moderationModelVersion', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'CommunityPost',
        column: col('moderationReviewedAt', 'timestamptz', {
          codecRef: { codecId: 'pg/timestamptz-string@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'CommunityPost',
        column: col('moderationReviewedById', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'CommunityPost',
        column: col('moderationStatus', 'text', {
          notNull: true,
          default: lit('approved'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.createIndex({
        schema: 'public',
        table: 'CommunityPost',
        index: 'CommunityPost_communityId_moderationStatus_idx_97a384bc',
        columns: ['communityId', 'moderationStatus'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CommunityPost',
        index: 'CommunityPost_moderationReviewedById_idx_134d4b54',
        columns: ['moderationReviewedById'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CommunityPost',
        foreignKey: {
          name: 'CommunityPost_moderationReviewedById_fkey',
          columns: ['moderationReviewedById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
