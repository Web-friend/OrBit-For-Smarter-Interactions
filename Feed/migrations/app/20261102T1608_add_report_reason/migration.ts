#!/usr/bin/env -S bun
import type { Contract as End } from '../../snapshots/6fe1fcae2702471cc44a7156286f5ccc754b6417a4c44f78e2b166f6c154429f/contract';
import endContract from '../../snapshots/6fe1fcae2702471cc44a7156286f5ccc754b6417a4c44f78e2b166f6c154429f/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/85a8559259424813c9d3ad31027b35367ffd4ca75d2a8979cb069c8006abc4a0/contract';
import startContract from '../../snapshots/85a8559259424813c9d3ad31027b35367ffd4ca75d2a8979cb069c8006abc4a0/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'CommunityReport',
        column: col('reason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
