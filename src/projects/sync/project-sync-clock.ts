import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';

@Injectable()
export class ProjectSyncClock {
  constructor(private readonly dataSource: DataSource) {}

  run<T>(contractorId: string, work: (manager: EntityManager, checkpoint: Date) => Promise<T>): Promise<T> {
    return this.dataSource.transaction('READ COMMITTED', async (manager) => {
      // The row stays locked until the project write or list read commits.
      const [row]: { checkpoint: Date }[] = await manager.query(`
        INSERT INTO project_sync_clocks (contractor_id, checkpoint)
        VALUES ($1, date_trunc('milliseconds', clock_timestamp()))
        ON CONFLICT (contractor_id) DO UPDATE SET checkpoint = GREATEST(
          date_trunc('milliseconds', clock_timestamp()),
          project_sync_clocks.checkpoint + interval '1 millisecond'
        )
        RETURNING checkpoint
      `, [contractorId]);

      return work(manager, row.checkpoint);
    });
  }
}
