import type { MigrationInterface, QueryRunner } from 'typeorm';

export class RequireProgressLocation1796800000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    if (!await queryRunner.hasTable('progress_entries')) return;

    // Los avances existentes se conservan: si alguno no tiene ubicación, hay que completarlo a mano.
    const [{ missing }]: { missing: number }[] = await queryRunner.query(
      'SELECT COUNT(*)::int AS missing FROM "progress_entries" WHERE "latitude" IS NULL OR "longitude" IS NULL',
    );
    if (missing > 0) {
      throw new Error(`${missing} progress entries have no location; fill latitude and longitude before migrating`);
    }

    await queryRunner.query('ALTER TABLE "progress_entries" ALTER COLUMN "latitude" SET NOT NULL');
    await queryRunner.query('ALTER TABLE "progress_entries" ALTER COLUMN "longitude" SET NOT NULL');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    if (!await queryRunner.hasTable('progress_entries')) return;

    await queryRunner.query('ALTER TABLE "progress_entries" ALTER COLUMN "latitude" DROP NOT NULL');
    await queryRunner.query('ALTER TABLE "progress_entries" ALTER COLUMN "longitude" DROP NOT NULL');
  }
}
