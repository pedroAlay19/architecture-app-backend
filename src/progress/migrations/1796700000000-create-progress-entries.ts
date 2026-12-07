import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProgressEntries1796700000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    if (!await queryRunner.hasTable('progress_entries')) {
      await queryRunner.query(`
        CREATE TABLE "progress_entries" (
          "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
          "quantity" decimal(14,2) NOT NULL,
          "recordedAt" timestamptz NOT NULL,
          "notes" text,
          "latitude" decimal(10,7),
          "longitude" decimal(10,7),
          "isActive" boolean NOT NULL DEFAULT true,
          "createdAt" timestamp NOT NULL DEFAULT now(),
          "updatedAt" timestamptz NOT NULL DEFAULT now(),
          "projectId" uuid NOT NULL,
          "budgetItemId" uuid NOT NULL,
          "recordedById" uuid NOT NULL,
          CONSTRAINT "PK_progress_entries" PRIMARY KEY ("id"),
          CONSTRAINT "FK_progress_entries_project" FOREIGN KEY ("projectId")
            REFERENCES "projects"("id") ON DELETE CASCADE,
          CONSTRAINT "FK_progress_entries_budget_item" FOREIGN KEY ("budgetItemId")
            REFERENCES "budget_items"("id") ON DELETE CASCADE,
          CONSTRAINT "FK_progress_entries_recorded_by" FOREIGN KEY ("recordedById")
            REFERENCES "users"("id") ON DELETE RESTRICT
        )
      `);
    }
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_progress_entries_project_recordedAt" ON "progress_entries" ("projectId", "recordedAt")');
    await queryRunner.query('CREATE INDEX IF NOT EXISTS "IDX_progress_entries_budget_item" ON "progress_entries" ("budgetItemId")');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    if (!await queryRunner.hasTable('progress_entries')) return;
    await queryRunner.query('DROP TABLE "progress_entries"');
  }
}
