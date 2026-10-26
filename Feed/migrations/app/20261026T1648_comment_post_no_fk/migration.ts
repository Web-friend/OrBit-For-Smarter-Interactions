#!/usr/bin/env -S bun
import type { Contract as End } from '../../snapshots/4411a675dbbcf71b50f916fd79f95cb418ea578f23c67edff534d378b67bf393/contract';
import endContract from '../../snapshots/4411a675dbbcf71b50f916fd79f95cb418ea578f23c67edff534d378b67bf393/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/a8c2f57da220291e1633007c5c5904e8a5e66b1a11de4c27a7721742f6c816f1/contract';
import startContract from '../../snapshots/a8c2f57da220291e1633007c5c5904e8a5e66b1a11de4c27a7721742f6c816f1/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'Comment',
        constraint: 'Comment_postId_fkey',
        kind: 'foreignKey',
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
