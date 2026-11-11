#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1045e7828bfd2d63b5a6f60303b5cb1c6a5fdc3b464ee2559410f0a0dd63e88a/contract';
import endContract from '../../snapshots/1045e7828bfd2d63b5a6f60303b5cb1c6a5fdc3b464ee2559410f0a0dd63e88a/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/884c3e0196401dd712f12d8bbfa2cb8010aa7313b7eaebeec0eb1008c9b0fd11/contract';
import startContract from '../../snapshots/884c3e0196401dd712f12d8bbfa2cb8010aa7313b7eaebeec0eb1008c9b0fd11/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, lit, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'CommunityComment',
        columns: [
          col('authorId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('communityPostId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('content', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('moderationConfidence', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('moderationEvaluatedAt', 'timestamptz', {
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('moderationLabel', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('moderationModelVersion', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('moderationReviewedAt', 'timestamptz', {
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('moderationReviewedById', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('moderationStatus', 'text', {
            notNull: true,
            default: lit('approved'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('parentId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CommunityComment',
        index: 'CommunityComment_authorId_idx_e47547ed',
        columns: ['authorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CommunityComment',
        index: 'CommunityComment_communityPostId_idx_554fb6f0',
        columns: ['communityPostId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CommunityComment',
        index: 'CommunityComment_communityPostId_moderationStatus_idx_82d08532',
        columns: ['communityPostId', 'moderationStatus'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CommunityComment',
        index: 'CommunityComment_moderationReviewedById_idx_134d4b54',
        columns: ['moderationReviewedById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CommunityComment',
        index: 'CommunityComment_parentId_idx_6a68f597',
        columns: ['parentId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CommunityComment',
        foreignKey: {
          name: 'CommunityComment_communityPostId_fkey',
          columns: ['communityPostId'],
          references: { schema: 'public', table: 'CommunityPost', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CommunityComment',
        foreignKey: {
          name: 'CommunityComment_authorId_fkey',
          columns: ['authorId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CommunityComment',
        foreignKey: {
          name: 'CommunityComment_parentId_fkey',
          columns: ['parentId'],
          references: { schema: 'public', table: 'CommunityComment', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CommunityComment',
        foreignKey: {
          name: 'CommunityComment_moderationReviewedById_fkey',
          columns: ['moderationReviewedById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
