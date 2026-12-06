import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProjectSyncClock1796587200000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE project_sync_clocks (
        contractor_id uuid PRIMARY KEY,
        checkpoint timestamptz NOT NULL
      )
    `);
    if (await queryRunner.hasTable('projects')) {
      await queryRunner.query(`
        ALTER TABLE projects ALTER COLUMN "updatedAt" TYPE timestamptz
        USING "updatedAt" AT TIME ZONE 'UTC'
      `);
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    if (await queryRunner.hasTable('projects')) {
      await queryRunner.query(`
        ALTER TABLE projects ALTER COLUMN "updatedAt" TYPE timestamp
        USING "updatedAt" AT TIME ZONE 'UTC'
      `);
    }
    await queryRunner.query('DROP TABLE project_sync_clocks');
  }
}
