import { MigrationInterface, QueryRunner } from 'typeorm';

/** Lets listeners hide a play from their history without losing it from play stats. */
export class AddPlayHistoryHiddenAt1795620000000 implements MigrationInterface {
  name = 'AddPlayHistoryHiddenAt1795620000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "play_history" ADD "hidden_at" TIMESTAMP WITH TIME ZONE`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "play_history" DROP COLUMN "hidden_at"`);
  }
}
