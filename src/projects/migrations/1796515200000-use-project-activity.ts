import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UseProjectActivity1796515200000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    // On a fresh development database, schema synchronization creates the table.
    if (!await queryRunner.hasTable('projects')) return;

    await queryRunner.query('ALTER TABLE "projects" ADD COLUMN "isActive" boolean NOT NULL DEFAULT true');
    await queryRunner.query('UPDATE "projects" SET "isActive" = false WHERE "deletedAt" IS NOT NULL');
    await queryRunner.query('ALTER TABLE "projects" DROP COLUMN "deletedAt"');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    if (!await queryRunner.hasTable('projects')) return;

    await queryRunner.query('ALTER TABLE "projects" ADD COLUMN "deletedAt" timestamp');
    await queryRunner.query('UPDATE "projects" SET "deletedAt" = "updatedAt" WHERE "isActive" = false');
    await queryRunner.query('ALTER TABLE "projects" DROP COLUMN "isActive"');
  }
}
