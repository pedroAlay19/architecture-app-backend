import type { MigrationInterface, QueryRunner } from 'typeorm';

const BUDGET_ITEM_FOREIGN_KEYS = `
  SELECT con.conname AS name
  FROM pg_constraint con
  JOIN pg_attribute att ON att.attrelid = con.conrelid AND att.attnum = ANY(con.conkey)
  WHERE con.conrelid = 'progress_entries'::regclass
    AND con.contype = 'f'
    AND att.attname = 'budgetItemId'
`;

export class RestrictProgressBudgetItemDelete1796786400000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await this.replaceBudgetItemForeignKey(queryRunner, 'RESTRICT');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await this.replaceBudgetItemForeignKey(queryRunner, 'CASCADE');
  }

  // Schema synchronization names the constraint with a hash, so drop it by column.
  private async replaceBudgetItemForeignKey(
    queryRunner: QueryRunner,
    onDelete: 'RESTRICT' | 'CASCADE',
  ): Promise<void> {
    if (!await queryRunner.hasTable('progress_entries')) return;

    const constraints: { name: string }[] = await queryRunner.query(BUDGET_ITEM_FOREIGN_KEYS);
    for (const { name } of constraints) {
      await queryRunner.query(`ALTER TABLE "progress_entries" DROP CONSTRAINT "${name}"`);
    }
    await queryRunner.query(`
      ALTER TABLE "progress_entries"
        ADD CONSTRAINT "FK_progress_entries_budget_item" FOREIGN KEY ("budgetItemId")
        REFERENCES "budget_items"("id") ON DELETE ${onDelete}
    `);
  }
}
