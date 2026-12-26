import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "stop_rules" DROP COLUMN "estimate_formula";
  ALTER TABLE "stop_rules" DROP COLUMN "pace_factor";
  DROP TYPE "public"."enum_stop_rules_estimate_formula";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_stop_rules_estimate_formula" AS ENUM('naismith', 'tobler');
  ALTER TABLE "stop_rules" ADD COLUMN "estimate_formula" "enum_stop_rules_estimate_formula" DEFAULT 'naismith' NOT NULL;
  ALTER TABLE "stop_rules" ADD COLUMN "pace_factor" numeric DEFAULT 1 NOT NULL;`)
}
