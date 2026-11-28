import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDevices1795980000000 implements MigrationInterface {
  name = 'CreateDevices1795980000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "devices" ("id" SERIAL NOT NULL, "uid" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "code" character varying(64) NOT NULL, "name" character varying(120) NOT NULL, "is_active" boolean NOT NULL DEFAULT true, "last_seen_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "UQ_d78a04f5655f1296a845337a793" UNIQUE ("uid"), CONSTRAINT "PK_b1514758245c12daf43486dd1f0" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_devices_code" ON "devices" ("code") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE "device_uploads" ("id" SERIAL NOT NULL, "uid" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "device_id" integer NOT NULL, "storage_key" character varying(255) NOT NULL, "size_bytes" bigint NOT NULL, "content_type" character varying(255), "source_ip" character varying(64), CONSTRAINT "UQ_b6f2f76e37a6a8a87d38f0d6e4b" UNIQUE ("uid"), CONSTRAINT "PK_de424211ee155f44b7b0e99172d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_device_uploads_device_created" ON "device_uploads" ("device_id", "created_at")`,
    );
    await queryRunner.query(
      `ALTER TABLE "device_uploads" ADD CONSTRAINT "FK_14680d2e32f9750c47a53cfaa12" FOREIGN KEY ("device_id") REFERENCES "devices"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "device_uploads" DROP CONSTRAINT "FK_14680d2e32f9750c47a53cfaa12"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_device_uploads_device_created"`,
    );
    await queryRunner.query(`DROP TABLE "device_uploads"`);
    await queryRunner.query(`DROP INDEX "public"."uq_devices_code"`);
    await queryRunner.query(`DROP TABLE "devices"`);
  }
}
