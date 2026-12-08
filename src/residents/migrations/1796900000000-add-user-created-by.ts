import type { MigrationInterface, QueryRunner } from 'typeorm';

const CREATED_BY_FOREIGN_KEYS = `
  SELECT con.conname AS name
  FROM pg_constraint con
  JOIN pg_attribute att ON att.attrelid = con.conrelid AND att.attnum = ANY(con.conkey)
  WHERE con.conrelid = 'users'::regclass
    AND con.contype = 'f'
    AND att.attname = 'createdById'
`;

export class AddUserCreatedBy1796900000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    // On a fresh development database, schema synchronization creates the table.
    if (!await queryRunner.hasTable('users')) return;

    await queryRunner.query('ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "createdById" uuid');
    const foreignKeys: { name: string }[] = await queryRunner.query(CREATED_BY_FOREIGN_KEYS);
    if (!foreignKeys.length) {
      await queryRunner.query(`
        ALTER TABLE "users"
          ADD CONSTRAINT "FK_users_created_by" FOREIGN KEY ("createdById")
          REFERENCES "users"("id") ON DELETE SET NULL
      `);
    }
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_users_created_by" ON "users" ("createdById")');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    if (!await queryRunner.hasTable('users')) return;

    await queryRunner.query('DROP INDEX IF EXISTS "IDX_users_created_by"');
    await queryRunner.query('ALTER TABLE "users" DROP COLUMN IF EXISTS "createdById"');
  }
}
