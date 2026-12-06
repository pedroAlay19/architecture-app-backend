import type { MigrationInterface, QueryRunner } from 'typeorm';

export class DropProjectSyncClock1796673600000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE project_sync_clocks');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE project_sync_clocks (
        contractor_id uuid PRIMARY KEY,
        checkpoint timestamptz NOT NULL
      )
    `);
  }
}
