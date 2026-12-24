import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_itineraries_stops_estimate_stop_type" AS ENUM('regroup', 'rest', 'long-rest', 'lecture', 'camp', 'water', 'summit');
  CREATE TYPE "public"."enum_itineraries_stops_estimate_camp_confidence" AS ENUM('high', 'low');
  CREATE TYPE "public"."enum_itineraries_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__itineraries_v_version_stops_estimate_stop_type" AS ENUM('regroup', 'rest', 'long-rest', 'lecture', 'camp', 'water', 'summit');
  CREATE TYPE "public"."enum__itineraries_v_version_stops_estimate_camp_confidence" AS ENUM('high', 'low');
  CREATE TYPE "public"."enum__itineraries_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "itineraries_stops" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"waypoint_id" integer,
  	"waypoint_uuid" varchar,
  	"planned_arrival_day" numeric,
  	"planned_arrival_time" varchar,
  	"planned_departure_day" numeric,
  	"planned_departure_time" varchar,
  	"actual_uuid" varchar,
  	"actual_arrival_day" numeric,
  	"actual_arrival_time" varchar,
  	"actual_departure_day" numeric,
  	"actual_departure_time" varchar,
  	"estimate_travel_min" numeric,
  	"estimate_duration_min" numeric,
  	"estimate_stop_type" "enum_itineraries_stops_estimate_stop_type",
  	"estimate_camp_confidence" "enum_itineraries_stops_estimate_camp_confidence"
  );
  
  CREATE TABLE "itineraries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"route_id" integer,
  	"restricted" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_itineraries_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_itineraries_v_version_stops" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"waypoint_id" integer,
  	"waypoint_uuid" varchar,
  	"planned_arrival_day" numeric,
  	"planned_arrival_time" varchar,
  	"planned_departure_day" numeric,
  	"planned_departure_time" varchar,
  	"actual_uuid" varchar,
  	"actual_arrival_day" numeric,
  	"actual_arrival_time" varchar,
  	"actual_departure_day" numeric,
  	"actual_departure_time" varchar,
  	"estimate_travel_min" numeric,
  	"estimate_duration_min" numeric,
  	"estimate_stop_type" "enum__itineraries_v_version_stops_estimate_stop_type",
  	"estimate_camp_confidence" "enum__itineraries_v_version_stops_estimate_camp_confidence",
  	"_uuid" varchar
  );
  
  CREATE TABLE "_itineraries_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_route_id" integer,
  	"version_restricted" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__itineraries_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "itineraries_id" integer;
  ALTER TABLE "itineraries_stops" ADD CONSTRAINT "itineraries_stops_waypoint_id_waypoints_id_fk" FOREIGN KEY ("waypoint_id") REFERENCES "public"."waypoints"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "itineraries_stops" ADD CONSTRAINT "itineraries_stops_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."itineraries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "itineraries" ADD CONSTRAINT "itineraries_route_id_routes_id_fk" FOREIGN KEY ("route_id") REFERENCES "public"."routes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_itineraries_v_version_stops" ADD CONSTRAINT "_itineraries_v_version_stops_waypoint_id_waypoints_id_fk" FOREIGN KEY ("waypoint_id") REFERENCES "public"."waypoints"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_itineraries_v_version_stops" ADD CONSTRAINT "_itineraries_v_version_stops_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_itineraries_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_itineraries_v" ADD CONSTRAINT "_itineraries_v_parent_id_itineraries_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."itineraries"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_itineraries_v" ADD CONSTRAINT "_itineraries_v_version_route_id_routes_id_fk" FOREIGN KEY ("version_route_id") REFERENCES "public"."routes"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "itineraries_stops_order_idx" ON "itineraries_stops" USING btree ("_order");
  CREATE INDEX "itineraries_stops_parent_id_idx" ON "itineraries_stops" USING btree ("_parent_id");
  CREATE INDEX "itineraries_stops_waypoint_idx" ON "itineraries_stops" USING btree ("waypoint_id");
  CREATE INDEX "itineraries_stops_waypoint_uuid_idx" ON "itineraries_stops" USING btree ("waypoint_uuid");
  CREATE INDEX "itineraries_stops_actual_actual_uuid_idx" ON "itineraries_stops" USING btree ("actual_uuid");
  CREATE INDEX "itineraries_route_idx" ON "itineraries" USING btree ("route_id");
  CREATE INDEX "itineraries_restricted_idx" ON "itineraries" USING btree ("restricted");
  CREATE INDEX "itineraries_updated_at_idx" ON "itineraries" USING btree ("updated_at");
  CREATE INDEX "itineraries_created_at_idx" ON "itineraries" USING btree ("created_at");
  CREATE INDEX "itineraries__status_idx" ON "itineraries" USING btree ("_status");
  CREATE INDEX "_itineraries_v_version_stops_order_idx" ON "_itineraries_v_version_stops" USING btree ("_order");
  CREATE INDEX "_itineraries_v_version_stops_parent_id_idx" ON "_itineraries_v_version_stops" USING btree ("_parent_id");
  CREATE INDEX "_itineraries_v_version_stops_waypoint_idx" ON "_itineraries_v_version_stops" USING btree ("waypoint_id");
  CREATE INDEX "_itineraries_v_version_stops_waypoint_uuid_idx" ON "_itineraries_v_version_stops" USING btree ("waypoint_uuid");
  CREATE INDEX "_itineraries_v_version_stops_actual_actual_uuid_idx" ON "_itineraries_v_version_stops" USING btree ("actual_uuid");
  CREATE INDEX "_itineraries_v_parent_idx" ON "_itineraries_v" USING btree ("parent_id");
  CREATE INDEX "_itineraries_v_version_version_route_idx" ON "_itineraries_v" USING btree ("version_route_id");
  CREATE INDEX "_itineraries_v_version_version_restricted_idx" ON "_itineraries_v" USING btree ("version_restricted");
  CREATE INDEX "_itineraries_v_version_version_updated_at_idx" ON "_itineraries_v" USING btree ("version_updated_at");
  CREATE INDEX "_itineraries_v_version_version_created_at_idx" ON "_itineraries_v" USING btree ("version_created_at");
  CREATE INDEX "_itineraries_v_version_version__status_idx" ON "_itineraries_v" USING btree ("version__status");
  CREATE INDEX "_itineraries_v_created_at_idx" ON "_itineraries_v" USING btree ("created_at");
  CREATE INDEX "_itineraries_v_updated_at_idx" ON "_itineraries_v" USING btree ("updated_at");
  CREATE INDEX "_itineraries_v_latest_idx" ON "_itineraries_v" USING btree ("latest");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_itineraries_fk" FOREIGN KEY ("itineraries_id") REFERENCES "public"."itineraries"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_itineraries_id_idx" ON "payload_locked_documents_rels" USING btree ("itineraries_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "itineraries_stops" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "itineraries" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_itineraries_v_version_stops" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_itineraries_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "itineraries_stops" CASCADE;
  DROP TABLE "itineraries" CASCADE;
  DROP TABLE "_itineraries_v_version_stops" CASCADE;
  DROP TABLE "_itineraries_v" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_itineraries_fk";
  
  DROP INDEX "payload_locked_documents_rels_itineraries_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "itineraries_id";
  DROP TYPE "public"."enum_itineraries_stops_estimate_stop_type";
  DROP TYPE "public"."enum_itineraries_stops_estimate_camp_confidence";
  DROP TYPE "public"."enum_itineraries_status";
  DROP TYPE "public"."enum__itineraries_v_version_stops_estimate_stop_type";
  DROP TYPE "public"."enum__itineraries_v_version_stops_estimate_camp_confidence";
  DROP TYPE "public"."enum__itineraries_v_version_status";`)
}
