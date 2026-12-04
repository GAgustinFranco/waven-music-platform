import { MigrationInterface, QueryRunner } from 'typeorm';

/** Music info that feeds Explore's curated playlists, and the ones each user saves. */
export class AddExplore1795630000000 implements MigrationInterface {
  name = 'AddExplore1795630000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "tracks" ADD "genres" text array NOT NULL DEFAULT '{}'`);
    await queryRunner.query(`ALTER TABLE "tracks" ADD "tags" text array NOT NULL DEFAULT '{}'`);
    await queryRunner.query(`ALTER TABLE "tracks" ADD "speed" character varying(10)`);
    await queryRunner.query(`ALTER TABLE "tracks" ADD "instrumental" boolean`);
    await queryRunner.query(`ALTER TABLE "tracks" ADD "music_info_at" TIMESTAMP WITH TIME ZONE`);
    await queryRunner.query(
      `CREATE TABLE "saved_playlists" ("user_id" uuid NOT NULL, "slug" character varying(60) NOT NULL, "saved_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_7529eebb17b5ce1256bb7954a6d" PRIMARY KEY ("user_id", "slug"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_saved_playlists_user_saved_at" ON "saved_playlists" ("user_id", "saved_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "saved_playlists" ADD CONSTRAINT "FK_8a083fbf6c07ed4c1c37a137c87" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "saved_playlists" DROP CONSTRAINT "FK_8a083fbf6c07ed4c1c37a137c87"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_saved_playlists_user_saved_at"`);
    await queryRunner.query(`DROP TABLE "saved_playlists"`);
    await queryRunner.query(`ALTER TABLE "tracks" DROP COLUMN "music_info_at"`);
    await queryRunner.query(`ALTER TABLE "tracks" DROP COLUMN "instrumental"`);
    await queryRunner.query(`ALTER TABLE "tracks" DROP COLUMN "speed"`);
    await queryRunner.query(`ALTER TABLE "tracks" DROP COLUMN "tags"`);
    await queryRunner.query(`ALTER TABLE "tracks" DROP COLUMN "genres"`);
  }
}
