import type { MigrationInterface, QueryRunner } from 'typeorm';

const RESIDENT_FOREIGN_KEYS = `
  SELECT con.conname AS name
  FROM pg_constraint con
  JOIN pg_attribute att ON att.attrelid = con.conrelid AND att.attnum = ANY(con.conkey)
  WHERE con.conrelid = 'projects'::regclass
    AND con.contype = 'f'
    AND att.attname = 'residentId'
`;

export class AddProjectResident1796790000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    // On a fresh development database, schema synchronization creates the table.
    if (!await queryRunner.hasTable('projects')) return;

    await queryRunner.query('ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "residentId" uuid');
    const foreignKeys: { name: string }[] = await queryRunner.query(RESIDENT_FOREIGN_KEYS);
    if (!foreignKeys.length) {
      await queryRunner.query(`
        ALTER TABLE "projects"
          ADD CONSTRAINT "FK_projects_resident" FOREIGN KEY ("residentId")
          REFERENCES "users"("id") ON DELETE SET NULL
      `);
    }
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_projects_resident" ON "projects" ("residentId")');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    if (!await queryRunner.hasTable('projects')) return;

    await queryRunner.query('DROP INDEX IF EXISTS "IDX_projects_resident"');
    await queryRunner.query('ALTER TABLE "projects" DROP COLUMN IF EXISTS "residentId"');
  }
}
