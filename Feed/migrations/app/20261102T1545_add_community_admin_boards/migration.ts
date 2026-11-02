#!/usr/bin/env -S bun
import type { Contract as Start } from '../../snapshots/4411a675dbbcf71b50f916fd79f95cb418ea578f23c67edff534d378b67bf393/contract';
import startContract from '../../snapshots/4411a675dbbcf71b50f916fd79f95cb418ea578f23c67edff534d378b67bf393/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/85a8559259424813c9d3ad31027b35367ffd4ca75d2a8979cb069c8006abc4a0/contract';
import endContract from '../../snapshots/85a8559259424813c9d3ad31027b35367ffd4ca75d2a8979cb069c8006abc4a0/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
} from '@prisma/orm-postgres/migration';
import postgres from '@prisma/orm-postgres/runtime';

// Built lazily but bound to the end contract once, so the data transform's
// query plans are written against the contract the migration is heading to.
const db = postgres<End>({ contractJson: endContract });

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'Admin',
        columns: [
          col('communityId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('mode', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'Admin_mode_check_1b52413b',
            "\"mode\" IN ('absolute', 'partial', 'view_only')",
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'CommunityJoinRequest',
        columns: [
          col('communityId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('note', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'CommunityReport',
        columns: [
          col('communityId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('communityPostId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('reporterId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('resolvedAt', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-string@1' } }),
          col('resolvedById', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('open'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'CommunityPost',
        column: col('pinnedAt', 'timestamptz', {
          codecRef: { codecId: 'pg/timestamptz-string@1' },
        }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'Admin',
        constraint: 'Admin_userId_communityId_key',
        columns: ['userId', 'communityId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CommunityJoinRequest',
        constraint: 'CommunityJoinRequest_userId_communityId_key',
        columns: ['userId', 'communityId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CommunityReport',
        constraint: 'CommunityReport_reporterId_communityPostId_key',
        columns: ['reporterId', 'communityPostId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Admin',
        index: 'Admin_communityId_idx_e2c72225',
        columns: ['communityId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Admin',
        index: 'Admin_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CommunityJoinRequest',
        index: 'CommunityJoinRequest_communityId_idx_e2c72225',
        columns: ['communityId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CommunityJoinRequest',
        index: 'CommunityJoinRequest_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CommunityReport',
        index: 'CommunityReport_communityId_idx_e2c72225',
        columns: ['communityId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CommunityReport',
        index: 'CommunityReport_communityPostId_idx_554fb6f0',
        columns: ['communityPostId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CommunityReport',
        index: 'CommunityReport_reporterId_idx_aa245831',
        columns: ['reporterId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CommunityReport',
        index: 'CommunityReport_resolvedById_idx_fc75edc7',
        columns: ['resolvedById'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Admin',
        foreignKey: {
          name: 'Admin_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Admin',
        foreignKey: {
          name: 'Admin_communityId_fkey',
          columns: ['communityId'],
          references: { schema: 'public', table: 'Community', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CommunityJoinRequest',
        foreignKey: {
          name: 'CommunityJoinRequest_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CommunityJoinRequest',
        foreignKey: {
          name: 'CommunityJoinRequest_communityId_fkey',
          columns: ['communityId'],
          references: { schema: 'public', table: 'Community', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CommunityReport',
        foreignKey: {
          name: 'CommunityReport_reporterId_fkey',
          columns: ['reporterId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CommunityReport',
        foreignKey: {
          name: 'CommunityReport_communityId_fkey',
          columns: ['communityId'],
          references: { schema: 'public', table: 'Community', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CommunityReport',
        foreignKey: {
          name: 'CommunityReport_communityPostId_fkey',
          columns: ['communityPostId'],
          references: { schema: 'public', table: 'CommunityPost', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CommunityReport',
        foreignKey: {
          name: 'CommunityReport_resolvedById_fkey',
          columns: ['resolvedById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      // Communities that were made before the admin table existed get their
      // creator seated as absolute admin, the same way a community created
      // after this change is seated.
      this.dataTransform(db.contract, 'backfill-absolute-admins', {
        check: () =>
          db.raw
            .sql`select c."id" from "public"."Community" c where not exists (
              select 1 from "public"."Admin" a
              where a."communityId" = c."id" and a."userId" = c."creatorId"
            ) limit 1`.returnsRow({ id: 'pg/int4@1' }),
        run: () =>
          db.raw
            .sql`insert into "public"."Admin" ("userId", "communityId", "mode", "createdAt", "updatedAt")
              select c."creatorId", c."id", 'absolute', now(), now()
              from "public"."Community" c
              where not exists (
                select 1 from "public"."Admin" a
                where a."communityId" = c."id" and a."userId" = c."creatorId"
              )`.affectedCount(),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
