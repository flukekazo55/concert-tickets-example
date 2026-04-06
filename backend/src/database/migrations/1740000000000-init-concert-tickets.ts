import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitConcertTickets1740000000000 implements MigrationInterface {
  name = 'InitConcertTickets1740000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');

    await queryRunner.query(`
      CREATE TYPE "public"."reservation_status_enum"
      AS ENUM('ACTIVE', 'CANCELED')
    `);

    await queryRunner.query(`
      CREATE TYPE "public"."activity_action_enum"
      AS ENUM('CONCERT_CREATED', 'CONCERT_DELETED', 'SEAT_RESERVED', 'RESERVATION_CANCELED')
    `);

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "external_id" character varying(120) NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_external_id" UNIQUE ("external_id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "concerts" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying(255) NOT NULL,
        "description" text NOT NULL,
        "total_seats" integer NOT NULL,
        "reserved_seats" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_concerts_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "reservations" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "user_id" uuid NOT NULL,
        "concert_id" uuid NOT NULL,
        "status" "public"."reservation_status_enum" NOT NULL DEFAULT 'ACTIVE',
        "reserved_at" TIMESTAMPTZ NOT NULL,
        "canceled_at" TIMESTAMPTZ,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_reservations_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_reservations_user_concert" UNIQUE ("user_id", "concert_id")
      )
    `);

    await queryRunner.query(
      'CREATE INDEX "IDX_reservations_user_id" ON "reservations" ("user_id")',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_reservations_concert_id" ON "reservations" ("concert_id")',
    );

    await queryRunner.query(`
      CREATE TABLE "activity_logs" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "action" "public"."activity_action_enum" NOT NULL,
        "user_id" uuid,
        "user_external_id" character varying(120),
        "concert_id" uuid,
        "concert_name" character varying(255) NOT NULL,
        "total_seats" integer NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "PK_activity_logs_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(
      'CREATE INDEX "IDX_activity_logs_action" ON "activity_logs" ("action")',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_activity_logs_user_id" ON "activity_logs" ("user_id")',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_activity_logs_user_external_id" ON "activity_logs" ("user_external_id")',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_activity_logs_concert_id" ON "activity_logs" ("concert_id")',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_activity_logs_created_at" ON "activity_logs" ("created_at")',
    );

    await queryRunner.query(`
      ALTER TABLE "reservations"
      ADD CONSTRAINT "FK_reservations_user"
      FOREIGN KEY ("user_id") REFERENCES "users"("id")
      ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "reservations"
      ADD CONSTRAINT "FK_reservations_concert"
      FOREIGN KEY ("concert_id") REFERENCES "concerts"("id")
      ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "activity_logs"
      ADD CONSTRAINT "FK_activity_logs_user"
      FOREIGN KEY ("user_id") REFERENCES "users"("id")
      ON DELETE SET NULL ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "activity_logs"
      ADD CONSTRAINT "FK_activity_logs_concert"
      FOREIGN KEY ("concert_id") REFERENCES "concerts"("id")
      ON DELETE SET NULL ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "activity_logs" DROP CONSTRAINT "FK_activity_logs_concert"',
    );
    await queryRunner.query(
      'ALTER TABLE "activity_logs" DROP CONSTRAINT "FK_activity_logs_user"',
    );
    await queryRunner.query(
      'ALTER TABLE "reservations" DROP CONSTRAINT "FK_reservations_concert"',
    );
    await queryRunner.query(
      'ALTER TABLE "reservations" DROP CONSTRAINT "FK_reservations_user"',
    );

    await queryRunner.query(
      'DROP INDEX "public"."IDX_activity_logs_created_at"',
    );
    await queryRunner.query(
      'DROP INDEX "public"."IDX_activity_logs_concert_id"',
    );
    await queryRunner.query(
      'DROP INDEX "public"."IDX_activity_logs_user_external_id"',
    );
    await queryRunner.query('DROP INDEX "public"."IDX_activity_logs_user_id"');
    await queryRunner.query('DROP INDEX "public"."IDX_activity_logs_action"');
    await queryRunner.query('DROP TABLE "activity_logs"');

    await queryRunner.query(
      'DROP INDEX "public"."IDX_reservations_concert_id"',
    );
    await queryRunner.query('DROP INDEX "public"."IDX_reservations_user_id"');
    await queryRunner.query('DROP TABLE "reservations"');
    await queryRunner.query('DROP TABLE "concerts"');
    await queryRunner.query('DROP TABLE "users"');

    await queryRunner.query('DROP TYPE "public"."activity_action_enum"');
    await queryRunner.query('DROP TYPE "public"."reservation_status_enum"');
  }
}
