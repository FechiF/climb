import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_itineraries_entries_kind" AS ENUM('depart', 'arrive', 'activity');
  CREATE TYPE "public"."enum__itineraries_v_version_entries_kind" AS ENUM('depart', 'arrive', 'activity');
  CREATE TABLE "itineraries_entries" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"day" numeric,
  	"time" varchar,
  	"kind" "enum_itineraries_entries_kind" DEFAULT 'activity',
  	"activity" varchar,
  	"waypoint_id" integer,
  	"place_name" varchar,
  	"waypoint_uuid" varchar,
  	"notes" varchar,
  	"actual_day" numeric,
  	"actual_time" varchar,
  	"estimate_travel_min" numeric
  );
  
  CREATE TABLE "_itineraries_v_version_entries" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"day" numeric,
  	"time" varchar,
  	"kind" "enum__itineraries_v_version_entries_kind" DEFAULT 'activity',
  	"activity" varchar,
  	"waypoint_id" integer,
  	"place_name" varchar,
  	"waypoint_uuid" varchar,
  	"notes" varchar,
  	"actual_day" numeric,
  	"actual_time" varchar,
  	"estimate_travel_min" numeric,
  	"_uuid" varchar
  );
  
  ALTER TABLE "itineraries" ADD COLUMN "start_date" timestamp(3) with time zone;
  ALTER TABLE "_itineraries_v" ADD COLUMN "version_start_date" timestamp(3) with time zone;
  ALTER TABLE "itineraries_entries" ADD CONSTRAINT "itineraries_entries_waypoint_id_waypoints_id_fk" FOREIGN KEY ("waypoint_id") REFERENCES "public"."waypoints"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "itineraries_entries" ADD CONSTRAINT "itineraries_entries_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."itineraries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_itineraries_v_version_entries" ADD CONSTRAINT "_itineraries_v_version_entries_waypoint_id_waypoints_id_fk" FOREIGN KEY ("waypoint_id") REFERENCES "public"."waypoints"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_itineraries_v_version_entries" ADD CONSTRAINT "_itineraries_v_version_entries_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_itineraries_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "itineraries_entries_order_idx" ON "itineraries_entries" USING btree ("_order");
  CREATE INDEX "itineraries_entries_parent_id_idx" ON "itineraries_entries" USING btree ("_parent_id");
  CREATE INDEX "itineraries_entries_waypoint_idx" ON "itineraries_entries" USING btree ("waypoint_id");
  CREATE INDEX "itineraries_entries_waypoint_uuid_idx" ON "itineraries_entries" USING btree ("waypoint_uuid");
  CREATE INDEX "_itineraries_v_version_entries_order_idx" ON "_itineraries_v_version_entries" USING btree ("_order");
  CREATE INDEX "_itineraries_v_version_entries_parent_id_idx" ON "_itineraries_v_version_entries" USING btree ("_parent_id");
  CREATE INDEX "_itineraries_v_version_entries_waypoint_idx" ON "_itineraries_v_version_entries" USING btree ("waypoint_id");
  CREATE INDEX "_itineraries_v_version_entries_waypoint_uuid_idx" ON "_itineraries_v_version_entries" USING btree ("waypoint_uuid");
  ALTER TABLE "itineraries_stops" DROP COLUMN "planned_arrival_day";
  ALTER TABLE "itineraries_stops" DROP COLUMN "planned_arrival_time";
  ALTER TABLE "itineraries_stops" DROP COLUMN "planned_departure_day";
  ALTER TABLE "itineraries_stops" DROP COLUMN "planned_departure_time";
  ALTER TABLE "itineraries_stops" DROP COLUMN "estimate_travel_min";
  ALTER TABLE "_itineraries_v_version_stops" DROP COLUMN "planned_arrival_day";
  ALTER TABLE "_itineraries_v_version_stops" DROP COLUMN "planned_arrival_time";
  ALTER TABLE "_itineraries_v_version_stops" DROP COLUMN "planned_departure_day";
  ALTER TABLE "_itineraries_v_version_stops" DROP COLUMN "planned_departure_time";
  ALTER TABLE "_itineraries_v_version_stops" DROP COLUMN "estimate_travel_min";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "itineraries_entries" CASCADE;
  DROP TABLE "_itineraries_v_version_entries" CASCADE;
  ALTER TABLE "itineraries_stops" ADD COLUMN "planned_arrival_day" numeric;
  ALTER TABLE "itineraries_stops" ADD COLUMN "planned_arrival_time" varchar;
  ALTER TABLE "itineraries_stops" ADD COLUMN "planned_departure_day" numeric;
  ALTER TABLE "itineraries_stops" ADD COLUMN "planned_departure_time" varchar;
  ALTER TABLE "itineraries_stops" ADD COLUMN "estimate_travel_min" numeric;
  ALTER TABLE "_itineraries_v_version_stops" ADD COLUMN "planned_arrival_day" numeric;
  ALTER TABLE "_itineraries_v_version_stops" ADD COLUMN "planned_arrival_time" varchar;
  ALTER TABLE "_itineraries_v_version_stops" ADD COLUMN "planned_departure_day" numeric;
  ALTER TABLE "_itineraries_v_version_stops" ADD COLUMN "planned_departure_time" varchar;
  ALTER TABLE "_itineraries_v_version_stops" ADD COLUMN "estimate_travel_min" numeric;
  ALTER TABLE "itineraries" DROP COLUMN "start_date";
  ALTER TABLE "_itineraries_v" DROP COLUMN "version_start_date";
  DROP TYPE "public"."enum_itineraries_entries_kind";
  DROP TYPE "public"."enum__itineraries_v_version_entries_kind";`)
}
