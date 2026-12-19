import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_routes_kind" AS ENUM('main', 'side-trip');
  CREATE TYPE "public"."enum_routes_route_status" AS ENUM('proposed', 'explored', 'established', 'not-viable');
  CREATE TYPE "public"."enum_routes_route_type" AS ENUM('out-and-back', 'traverse', 'loop', 'other');
  CREATE TYPE "public"."enum_routes_difficulty_level" AS ENUM('1', '2', '3');
  CREATE TYPE "public"."enum_routes_provenance_source_type" AS ENUM('historical-report', 'member-observation', 'official', 'field-survey', 'other');
  CREATE TYPE "public"."enum_routes_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__routes_v_version_kind" AS ENUM('main', 'side-trip');
  CREATE TYPE "public"."enum__routes_v_version_route_status" AS ENUM('proposed', 'explored', 'established', 'not-viable');
  CREATE TYPE "public"."enum__routes_v_version_route_type" AS ENUM('out-and-back', 'traverse', 'loop', 'other');
  CREATE TYPE "public"."enum__routes_v_version_difficulty_level" AS ENUM('1', '2', '3');
  CREATE TYPE "public"."enum__routes_v_version_provenance_source_type" AS ENUM('historical-report', 'member-observation', 'official', 'field-survey', 'other');
  CREATE TYPE "public"."enum__routes_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_mountains_provenance_source_type" AS ENUM('historical-report', 'member-observation', 'official', 'field-survey', 'other');
  CREATE TYPE "public"."enum_mountains_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__mountains_v_version_provenance_source_type" AS ENUM('historical-report', 'member-observation', 'official', 'field-survey', 'other');
  CREATE TYPE "public"."enum__mountains_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_waypoints_type" AS ENUM('summit', 'jump-off', 'campsite', 'water', 'landmark', 'junction', 'hazard', 'evacuation-exit', 'checkpoint', 'waterfall', 'river-crossing', 'beach', 'cave', 'viewpoint');
  CREATE TYPE "public"."enum_waypoints_provenance_source_type" AS ENUM('historical-report', 'member-observation', 'official', 'field-survey', 'other');
  CREATE TYPE "public"."enum_waypoints_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__waypoints_v_version_type" AS ENUM('summit', 'jump-off', 'campsite', 'water', 'landmark', 'junction', 'hazard', 'evacuation-exit', 'checkpoint', 'waterfall', 'river-crossing', 'beach', 'cave', 'viewpoint');
  CREATE TYPE "public"."enum__waypoints_v_version_provenance_source_type" AS ENUM('historical-report', 'member-observation', 'official', 'field-survey', 'other');
  CREATE TYPE "public"."enum__waypoints_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_gpx_files_kind" AS ENUM('recorded', 'planned');
  CREATE TYPE "public"."enum_contacts_category" AS ENUM('hospital', 'rescue', 'police', 'barangay', 'denr', 'permit-office', 'guide', 'transport', 'outfitter', 'other');
  CREATE TYPE "public"."enum_contacts_provenance_source_type" AS ENUM('historical-report', 'member-observation', 'official', 'field-survey', 'other');
  CREATE TYPE "public"."enum_contacts_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__contacts_v_version_category" AS ENUM('hospital', 'rescue', 'police', 'barangay', 'denr', 'permit-office', 'guide', 'transport', 'outfitter', 'other');
  CREATE TYPE "public"."enum__contacts_v_version_provenance_source_type" AS ENUM('historical-report', 'member-observation', 'official', 'field-survey', 'other');
  CREATE TYPE "public"."enum__contacts_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "routes_aliases" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar
  );
  
  CREATE TABLE "routes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"slug" varchar,
  	"kind" "enum_routes_kind" DEFAULT 'main',
  	"junction_id" integer,
  	"route_status" "enum_routes_route_status" DEFAULT 'established',
  	"route_type" "enum_routes_route_type",
  	"jump_off_name" varchar,
  	"jump_off" geometry(Point),
  	"description" varchar,
  	"difficulty_level" "enum_routes_difficulty_level",
  	"difficulty_rationale" varchar,
  	"gpx_id" integer,
  	"restricted" boolean DEFAULT false,
  	"provenance_source_type" "enum_routes_provenance_source_type",
  	"provenance_source_ref" varchar,
  	"provenance_observed_on" timestamp(3) with time zone,
  	"provenance_verified_on" timestamp(3) with time zone,
  	"provenance_verified_by_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_routes_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "routes_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"mountains_id" integer,
  	"routes_id" integer,
  	"media_id" integer
  );
  
  CREATE TABLE "_routes_v_version_aliases" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_routes_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_slug" varchar,
  	"version_kind" "enum__routes_v_version_kind" DEFAULT 'main',
  	"version_junction_id" integer,
  	"version_route_status" "enum__routes_v_version_route_status" DEFAULT 'established',
  	"version_route_type" "enum__routes_v_version_route_type",
  	"version_jump_off_name" varchar,
  	"version_jump_off" geometry(Point),
  	"version_description" varchar,
  	"version_difficulty_level" "enum__routes_v_version_difficulty_level",
  	"version_difficulty_rationale" varchar,
  	"version_gpx_id" integer,
  	"version_restricted" boolean DEFAULT false,
  	"version_provenance_source_type" "enum__routes_v_version_provenance_source_type",
  	"version_provenance_source_ref" varchar,
  	"version_provenance_observed_on" timestamp(3) with time zone,
  	"version_provenance_verified_on" timestamp(3) with time zone,
  	"version_provenance_verified_by_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__routes_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_routes_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"mountains_id" integer,
  	"routes_id" integer,
  	"media_id" integer
  );
  
  CREATE TABLE "mountains_aliases" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar
  );
  
  CREATE TABLE "mountains" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"slug" varchar,
  	"province" varchar,
  	"region" varchar,
  	"elevation_masl" numeric,
  	"summit" geometry(Point),
  	"description" varchar,
  	"provenance_source_type" "enum_mountains_provenance_source_type",
  	"provenance_source_ref" varchar,
  	"provenance_observed_on" timestamp(3) with time zone,
  	"provenance_verified_on" timestamp(3) with time zone,
  	"provenance_verified_by_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_mountains_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "mountains_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "_mountains_v_version_aliases" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_mountains_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_slug" varchar,
  	"version_province" varchar,
  	"version_region" varchar,
  	"version_elevation_masl" numeric,
  	"version_summit" geometry(Point),
  	"version_description" varchar,
  	"version_provenance_source_type" "enum__mountains_v_version_provenance_source_type",
  	"version_provenance_source_ref" varchar,
  	"version_provenance_observed_on" timestamp(3) with time zone,
  	"version_provenance_verified_on" timestamp(3) with time zone,
  	"version_provenance_verified_by_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__mountains_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_mountains_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "waypoints" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"type" "enum_waypoints_type",
  	"location" geometry(Point),
  	"mountain_id" integer,
  	"notes" varchar,
  	"restricted" boolean DEFAULT false,
  	"provenance_source_type" "enum_waypoints_provenance_source_type",
  	"provenance_source_ref" varchar,
  	"provenance_observed_on" timestamp(3) with time zone,
  	"provenance_verified_on" timestamp(3) with time zone,
  	"provenance_verified_by_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_waypoints_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "waypoints_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"routes_id" integer
  );
  
  CREATE TABLE "_waypoints_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_type" "enum__waypoints_v_version_type",
  	"version_location" geometry(Point),
  	"version_mountain_id" integer,
  	"version_notes" varchar,
  	"version_restricted" boolean DEFAULT false,
  	"version_provenance_source_type" "enum__waypoints_v_version_provenance_source_type",
  	"version_provenance_source_ref" varchar,
  	"version_provenance_observed_on" timestamp(3) with time zone,
  	"version_provenance_verified_on" timestamp(3) with time zone,
  	"version_provenance_verified_by_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__waypoints_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_waypoints_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"routes_id" integer
  );
  
  CREATE TABLE "gpx_files" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"kind" "enum_gpx_files_kind" NOT NULL,
  	"recorded_on" timestamp(3) with time zone,
  	"recorded_by" varchar,
  	"restricted" boolean DEFAULT false,
  	"stats" jsonb,
  	"track" jsonb,
  	"profile" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "contacts_phones" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"number" varchar,
  	"label" varchar
  );
  
  CREATE TABLE "contacts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"category" "enum_contacts_category",
  	"email" varchar,
  	"address" varchar,
  	"location" geometry(Point),
  	"is_private_individual" boolean DEFAULT false,
  	"consent_on" timestamp(3) with time zone,
  	"notes" varchar,
  	"provenance_source_type" "enum_contacts_provenance_source_type",
  	"provenance_source_ref" varchar,
  	"provenance_observed_on" timestamp(3) with time zone,
  	"provenance_verified_on" timestamp(3) with time zone,
  	"provenance_verified_by_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_contacts_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "contacts_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"mountains_id" integer
  );
  
  CREATE TABLE "_contacts_v_version_phones" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"number" varchar,
  	"label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_contacts_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_category" "enum__contacts_v_version_category",
  	"version_email" varchar,
  	"version_address" varchar,
  	"version_location" geometry(Point),
  	"version_is_private_individual" boolean DEFAULT false,
  	"version_consent_on" timestamp(3) with time zone,
  	"version_notes" varchar,
  	"version_provenance_source_type" "enum__contacts_v_version_provenance_source_type",
  	"version_provenance_source_ref" varchar,
  	"version_provenance_observed_on" timestamp(3) with time zone,
  	"version_provenance_verified_on" timestamp(3) with time zone,
  	"version_provenance_verified_by_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__contacts_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_contacts_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"mountains_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "routes_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "mountains_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "waypoints_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "gpx_files_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "contacts_id" integer;
  ALTER TABLE "routes_aliases" ADD CONSTRAINT "routes_aliases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."routes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "routes" ADD CONSTRAINT "routes_junction_id_waypoints_id_fk" FOREIGN KEY ("junction_id") REFERENCES "public"."waypoints"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "routes" ADD CONSTRAINT "routes_gpx_id_gpx_files_id_fk" FOREIGN KEY ("gpx_id") REFERENCES "public"."gpx_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "routes" ADD CONSTRAINT "routes_provenance_verified_by_id_users_id_fk" FOREIGN KEY ("provenance_verified_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "routes_rels" ADD CONSTRAINT "routes_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."routes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "routes_rels" ADD CONSTRAINT "routes_rels_mountains_fk" FOREIGN KEY ("mountains_id") REFERENCES "public"."mountains"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "routes_rels" ADD CONSTRAINT "routes_rels_routes_fk" FOREIGN KEY ("routes_id") REFERENCES "public"."routes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "routes_rels" ADD CONSTRAINT "routes_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_routes_v_version_aliases" ADD CONSTRAINT "_routes_v_version_aliases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_routes_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_routes_v" ADD CONSTRAINT "_routes_v_parent_id_routes_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."routes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_routes_v" ADD CONSTRAINT "_routes_v_version_junction_id_waypoints_id_fk" FOREIGN KEY ("version_junction_id") REFERENCES "public"."waypoints"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_routes_v" ADD CONSTRAINT "_routes_v_version_gpx_id_gpx_files_id_fk" FOREIGN KEY ("version_gpx_id") REFERENCES "public"."gpx_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_routes_v" ADD CONSTRAINT "_routes_v_version_provenance_verified_by_id_users_id_fk" FOREIGN KEY ("version_provenance_verified_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_routes_v_rels" ADD CONSTRAINT "_routes_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_routes_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_routes_v_rels" ADD CONSTRAINT "_routes_v_rels_mountains_fk" FOREIGN KEY ("mountains_id") REFERENCES "public"."mountains"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_routes_v_rels" ADD CONSTRAINT "_routes_v_rels_routes_fk" FOREIGN KEY ("routes_id") REFERENCES "public"."routes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_routes_v_rels" ADD CONSTRAINT "_routes_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "mountains_aliases" ADD CONSTRAINT "mountains_aliases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."mountains"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "mountains" ADD CONSTRAINT "mountains_provenance_verified_by_id_users_id_fk" FOREIGN KEY ("provenance_verified_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "mountains_rels" ADD CONSTRAINT "mountains_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."mountains"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "mountains_rels" ADD CONSTRAINT "mountains_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_mountains_v_version_aliases" ADD CONSTRAINT "_mountains_v_version_aliases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_mountains_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_mountains_v" ADD CONSTRAINT "_mountains_v_parent_id_mountains_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."mountains"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_mountains_v" ADD CONSTRAINT "_mountains_v_version_provenance_verified_by_id_users_id_fk" FOREIGN KEY ("version_provenance_verified_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_mountains_v_rels" ADD CONSTRAINT "_mountains_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_mountains_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_mountains_v_rels" ADD CONSTRAINT "_mountains_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "waypoints" ADD CONSTRAINT "waypoints_mountain_id_mountains_id_fk" FOREIGN KEY ("mountain_id") REFERENCES "public"."mountains"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "waypoints" ADD CONSTRAINT "waypoints_provenance_verified_by_id_users_id_fk" FOREIGN KEY ("provenance_verified_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "waypoints_rels" ADD CONSTRAINT "waypoints_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."waypoints"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "waypoints_rels" ADD CONSTRAINT "waypoints_rels_routes_fk" FOREIGN KEY ("routes_id") REFERENCES "public"."routes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_waypoints_v" ADD CONSTRAINT "_waypoints_v_parent_id_waypoints_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."waypoints"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_waypoints_v" ADD CONSTRAINT "_waypoints_v_version_mountain_id_mountains_id_fk" FOREIGN KEY ("version_mountain_id") REFERENCES "public"."mountains"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_waypoints_v" ADD CONSTRAINT "_waypoints_v_version_provenance_verified_by_id_users_id_fk" FOREIGN KEY ("version_provenance_verified_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_waypoints_v_rels" ADD CONSTRAINT "_waypoints_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_waypoints_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_waypoints_v_rels" ADD CONSTRAINT "_waypoints_v_rels_routes_fk" FOREIGN KEY ("routes_id") REFERENCES "public"."routes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "contacts_phones" ADD CONSTRAINT "contacts_phones_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."contacts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "contacts" ADD CONSTRAINT "contacts_provenance_verified_by_id_users_id_fk" FOREIGN KEY ("provenance_verified_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "contacts_rels" ADD CONSTRAINT "contacts_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."contacts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "contacts_rels" ADD CONSTRAINT "contacts_rels_mountains_fk" FOREIGN KEY ("mountains_id") REFERENCES "public"."mountains"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_contacts_v_version_phones" ADD CONSTRAINT "_contacts_v_version_phones_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_contacts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_contacts_v" ADD CONSTRAINT "_contacts_v_parent_id_contacts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."contacts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_contacts_v" ADD CONSTRAINT "_contacts_v_version_provenance_verified_by_id_users_id_fk" FOREIGN KEY ("version_provenance_verified_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_contacts_v_rels" ADD CONSTRAINT "_contacts_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_contacts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_contacts_v_rels" ADD CONSTRAINT "_contacts_v_rels_mountains_fk" FOREIGN KEY ("mountains_id") REFERENCES "public"."mountains"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "routes_aliases_order_idx" ON "routes_aliases" USING btree ("_order");
  CREATE INDEX "routes_aliases_parent_id_idx" ON "routes_aliases" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "routes_slug_idx" ON "routes" USING btree ("slug");
  CREATE INDEX "routes_junction_idx" ON "routes" USING btree ("junction_id");
  CREATE INDEX "routes_difficulty_difficulty_level_idx" ON "routes" USING btree ("difficulty_level");
  CREATE INDEX "routes_gpx_idx" ON "routes" USING btree ("gpx_id");
  CREATE INDEX "routes_restricted_idx" ON "routes" USING btree ("restricted");
  CREATE INDEX "routes_provenance_provenance_verified_by_idx" ON "routes" USING btree ("provenance_verified_by_id");
  CREATE INDEX "routes_updated_at_idx" ON "routes" USING btree ("updated_at");
  CREATE INDEX "routes_created_at_idx" ON "routes" USING btree ("created_at");
  CREATE INDEX "routes__status_idx" ON "routes" USING btree ("_status");
  CREATE INDEX "routes_rels_order_idx" ON "routes_rels" USING btree ("order");
  CREATE INDEX "routes_rels_parent_idx" ON "routes_rels" USING btree ("parent_id");
  CREATE INDEX "routes_rels_path_idx" ON "routes_rels" USING btree ("path");
  CREATE INDEX "routes_rels_mountains_id_idx" ON "routes_rels" USING btree ("mountains_id");
  CREATE INDEX "routes_rels_routes_id_idx" ON "routes_rels" USING btree ("routes_id");
  CREATE INDEX "routes_rels_media_id_idx" ON "routes_rels" USING btree ("media_id");
  CREATE INDEX "_routes_v_version_aliases_order_idx" ON "_routes_v_version_aliases" USING btree ("_order");
  CREATE INDEX "_routes_v_version_aliases_parent_id_idx" ON "_routes_v_version_aliases" USING btree ("_parent_id");
  CREATE INDEX "_routes_v_parent_idx" ON "_routes_v" USING btree ("parent_id");
  CREATE INDEX "_routes_v_version_version_slug_idx" ON "_routes_v" USING btree ("version_slug");
  CREATE INDEX "_routes_v_version_version_junction_idx" ON "_routes_v" USING btree ("version_junction_id");
  CREATE INDEX "_routes_v_version_difficulty_version_difficulty_level_idx" ON "_routes_v" USING btree ("version_difficulty_level");
  CREATE INDEX "_routes_v_version_version_gpx_idx" ON "_routes_v" USING btree ("version_gpx_id");
  CREATE INDEX "_routes_v_version_version_restricted_idx" ON "_routes_v" USING btree ("version_restricted");
  CREATE INDEX "_routes_v_version_provenance_version_provenance_verified_idx" ON "_routes_v" USING btree ("version_provenance_verified_by_id");
  CREATE INDEX "_routes_v_version_version_updated_at_idx" ON "_routes_v" USING btree ("version_updated_at");
  CREATE INDEX "_routes_v_version_version_created_at_idx" ON "_routes_v" USING btree ("version_created_at");
  CREATE INDEX "_routes_v_version_version__status_idx" ON "_routes_v" USING btree ("version__status");
  CREATE INDEX "_routes_v_created_at_idx" ON "_routes_v" USING btree ("created_at");
  CREATE INDEX "_routes_v_updated_at_idx" ON "_routes_v" USING btree ("updated_at");
  CREATE INDEX "_routes_v_latest_idx" ON "_routes_v" USING btree ("latest");
  CREATE INDEX "_routes_v_rels_order_idx" ON "_routes_v_rels" USING btree ("order");
  CREATE INDEX "_routes_v_rels_parent_idx" ON "_routes_v_rels" USING btree ("parent_id");
  CREATE INDEX "_routes_v_rels_path_idx" ON "_routes_v_rels" USING btree ("path");
  CREATE INDEX "_routes_v_rels_mountains_id_idx" ON "_routes_v_rels" USING btree ("mountains_id");
  CREATE INDEX "_routes_v_rels_routes_id_idx" ON "_routes_v_rels" USING btree ("routes_id");
  CREATE INDEX "_routes_v_rels_media_id_idx" ON "_routes_v_rels" USING btree ("media_id");
  CREATE INDEX "mountains_aliases_order_idx" ON "mountains_aliases" USING btree ("_order");
  CREATE INDEX "mountains_aliases_parent_id_idx" ON "mountains_aliases" USING btree ("_parent_id");
  CREATE INDEX "mountains_name_idx" ON "mountains" USING btree ("name");
  CREATE UNIQUE INDEX "mountains_slug_idx" ON "mountains" USING btree ("slug");
  CREATE INDEX "mountains_province_idx" ON "mountains" USING btree ("province");
  CREATE INDEX "mountains_provenance_provenance_verified_by_idx" ON "mountains" USING btree ("provenance_verified_by_id");
  CREATE INDEX "mountains_updated_at_idx" ON "mountains" USING btree ("updated_at");
  CREATE INDEX "mountains_created_at_idx" ON "mountains" USING btree ("created_at");
  CREATE INDEX "mountains__status_idx" ON "mountains" USING btree ("_status");
  CREATE INDEX "mountains_rels_order_idx" ON "mountains_rels" USING btree ("order");
  CREATE INDEX "mountains_rels_parent_idx" ON "mountains_rels" USING btree ("parent_id");
  CREATE INDEX "mountains_rels_path_idx" ON "mountains_rels" USING btree ("path");
  CREATE INDEX "mountains_rels_media_id_idx" ON "mountains_rels" USING btree ("media_id");
  CREATE INDEX "_mountains_v_version_aliases_order_idx" ON "_mountains_v_version_aliases" USING btree ("_order");
  CREATE INDEX "_mountains_v_version_aliases_parent_id_idx" ON "_mountains_v_version_aliases" USING btree ("_parent_id");
  CREATE INDEX "_mountains_v_parent_idx" ON "_mountains_v" USING btree ("parent_id");
  CREATE INDEX "_mountains_v_version_version_name_idx" ON "_mountains_v" USING btree ("version_name");
  CREATE INDEX "_mountains_v_version_version_slug_idx" ON "_mountains_v" USING btree ("version_slug");
  CREATE INDEX "_mountains_v_version_version_province_idx" ON "_mountains_v" USING btree ("version_province");
  CREATE INDEX "_mountains_v_version_provenance_version_provenance_verif_idx" ON "_mountains_v" USING btree ("version_provenance_verified_by_id");
  CREATE INDEX "_mountains_v_version_version_updated_at_idx" ON "_mountains_v" USING btree ("version_updated_at");
  CREATE INDEX "_mountains_v_version_version_created_at_idx" ON "_mountains_v" USING btree ("version_created_at");
  CREATE INDEX "_mountains_v_version_version__status_idx" ON "_mountains_v" USING btree ("version__status");
  CREATE INDEX "_mountains_v_created_at_idx" ON "_mountains_v" USING btree ("created_at");
  CREATE INDEX "_mountains_v_updated_at_idx" ON "_mountains_v" USING btree ("updated_at");
  CREATE INDEX "_mountains_v_latest_idx" ON "_mountains_v" USING btree ("latest");
  CREATE INDEX "_mountains_v_rels_order_idx" ON "_mountains_v_rels" USING btree ("order");
  CREATE INDEX "_mountains_v_rels_parent_idx" ON "_mountains_v_rels" USING btree ("parent_id");
  CREATE INDEX "_mountains_v_rels_path_idx" ON "_mountains_v_rels" USING btree ("path");
  CREATE INDEX "_mountains_v_rels_media_id_idx" ON "_mountains_v_rels" USING btree ("media_id");
  CREATE INDEX "waypoints_type_idx" ON "waypoints" USING btree ("type");
  CREATE INDEX "waypoints_mountain_idx" ON "waypoints" USING btree ("mountain_id");
  CREATE INDEX "waypoints_restricted_idx" ON "waypoints" USING btree ("restricted");
  CREATE INDEX "waypoints_provenance_provenance_verified_by_idx" ON "waypoints" USING btree ("provenance_verified_by_id");
  CREATE INDEX "waypoints_updated_at_idx" ON "waypoints" USING btree ("updated_at");
  CREATE INDEX "waypoints_created_at_idx" ON "waypoints" USING btree ("created_at");
  CREATE INDEX "waypoints__status_idx" ON "waypoints" USING btree ("_status");
  CREATE INDEX "waypoints_rels_order_idx" ON "waypoints_rels" USING btree ("order");
  CREATE INDEX "waypoints_rels_parent_idx" ON "waypoints_rels" USING btree ("parent_id");
  CREATE INDEX "waypoints_rels_path_idx" ON "waypoints_rels" USING btree ("path");
  CREATE INDEX "waypoints_rels_routes_id_idx" ON "waypoints_rels" USING btree ("routes_id");
  CREATE INDEX "_waypoints_v_parent_idx" ON "_waypoints_v" USING btree ("parent_id");
  CREATE INDEX "_waypoints_v_version_version_type_idx" ON "_waypoints_v" USING btree ("version_type");
  CREATE INDEX "_waypoints_v_version_version_mountain_idx" ON "_waypoints_v" USING btree ("version_mountain_id");
  CREATE INDEX "_waypoints_v_version_version_restricted_idx" ON "_waypoints_v" USING btree ("version_restricted");
  CREATE INDEX "_waypoints_v_version_provenance_version_provenance_verif_idx" ON "_waypoints_v" USING btree ("version_provenance_verified_by_id");
  CREATE INDEX "_waypoints_v_version_version_updated_at_idx" ON "_waypoints_v" USING btree ("version_updated_at");
  CREATE INDEX "_waypoints_v_version_version_created_at_idx" ON "_waypoints_v" USING btree ("version_created_at");
  CREATE INDEX "_waypoints_v_version_version__status_idx" ON "_waypoints_v" USING btree ("version__status");
  CREATE INDEX "_waypoints_v_created_at_idx" ON "_waypoints_v" USING btree ("created_at");
  CREATE INDEX "_waypoints_v_updated_at_idx" ON "_waypoints_v" USING btree ("updated_at");
  CREATE INDEX "_waypoints_v_latest_idx" ON "_waypoints_v" USING btree ("latest");
  CREATE INDEX "_waypoints_v_rels_order_idx" ON "_waypoints_v_rels" USING btree ("order");
  CREATE INDEX "_waypoints_v_rels_parent_idx" ON "_waypoints_v_rels" USING btree ("parent_id");
  CREATE INDEX "_waypoints_v_rels_path_idx" ON "_waypoints_v_rels" USING btree ("path");
  CREATE INDEX "_waypoints_v_rels_routes_id_idx" ON "_waypoints_v_rels" USING btree ("routes_id");
  CREATE INDEX "gpx_files_restricted_idx" ON "gpx_files" USING btree ("restricted");
  CREATE INDEX "gpx_files_updated_at_idx" ON "gpx_files" USING btree ("updated_at");
  CREATE INDEX "gpx_files_created_at_idx" ON "gpx_files" USING btree ("created_at");
  CREATE UNIQUE INDEX "gpx_files_filename_idx" ON "gpx_files" USING btree ("filename");
  CREATE INDEX "contacts_phones_order_idx" ON "contacts_phones" USING btree ("_order");
  CREATE INDEX "contacts_phones_parent_id_idx" ON "contacts_phones" USING btree ("_parent_id");
  CREATE INDEX "contacts_category_idx" ON "contacts" USING btree ("category");
  CREATE INDEX "contacts_provenance_provenance_verified_by_idx" ON "contacts" USING btree ("provenance_verified_by_id");
  CREATE INDEX "contacts_updated_at_idx" ON "contacts" USING btree ("updated_at");
  CREATE INDEX "contacts_created_at_idx" ON "contacts" USING btree ("created_at");
  CREATE INDEX "contacts__status_idx" ON "contacts" USING btree ("_status");
  CREATE INDEX "contacts_rels_order_idx" ON "contacts_rels" USING btree ("order");
  CREATE INDEX "contacts_rels_parent_idx" ON "contacts_rels" USING btree ("parent_id");
  CREATE INDEX "contacts_rels_path_idx" ON "contacts_rels" USING btree ("path");
  CREATE INDEX "contacts_rels_mountains_id_idx" ON "contacts_rels" USING btree ("mountains_id");
  CREATE INDEX "_contacts_v_version_phones_order_idx" ON "_contacts_v_version_phones" USING btree ("_order");
  CREATE INDEX "_contacts_v_version_phones_parent_id_idx" ON "_contacts_v_version_phones" USING btree ("_parent_id");
  CREATE INDEX "_contacts_v_parent_idx" ON "_contacts_v" USING btree ("parent_id");
  CREATE INDEX "_contacts_v_version_version_category_idx" ON "_contacts_v" USING btree ("version_category");
  CREATE INDEX "_contacts_v_version_provenance_version_provenance_verifi_idx" ON "_contacts_v" USING btree ("version_provenance_verified_by_id");
  CREATE INDEX "_contacts_v_version_version_updated_at_idx" ON "_contacts_v" USING btree ("version_updated_at");
  CREATE INDEX "_contacts_v_version_version_created_at_idx" ON "_contacts_v" USING btree ("version_created_at");
  CREATE INDEX "_contacts_v_version_version__status_idx" ON "_contacts_v" USING btree ("version__status");
  CREATE INDEX "_contacts_v_created_at_idx" ON "_contacts_v" USING btree ("created_at");
  CREATE INDEX "_contacts_v_updated_at_idx" ON "_contacts_v" USING btree ("updated_at");
  CREATE INDEX "_contacts_v_latest_idx" ON "_contacts_v" USING btree ("latest");
  CREATE INDEX "_contacts_v_rels_order_idx" ON "_contacts_v_rels" USING btree ("order");
  CREATE INDEX "_contacts_v_rels_parent_idx" ON "_contacts_v_rels" USING btree ("parent_id");
  CREATE INDEX "_contacts_v_rels_path_idx" ON "_contacts_v_rels" USING btree ("path");
  CREATE INDEX "_contacts_v_rels_mountains_id_idx" ON "_contacts_v_rels" USING btree ("mountains_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_routes_fk" FOREIGN KEY ("routes_id") REFERENCES "public"."routes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_mountains_fk" FOREIGN KEY ("mountains_id") REFERENCES "public"."mountains"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_waypoints_fk" FOREIGN KEY ("waypoints_id") REFERENCES "public"."waypoints"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_gpx_files_fk" FOREIGN KEY ("gpx_files_id") REFERENCES "public"."gpx_files"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_contacts_fk" FOREIGN KEY ("contacts_id") REFERENCES "public"."contacts"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_routes_id_idx" ON "payload_locked_documents_rels" USING btree ("routes_id");
  CREATE INDEX "payload_locked_documents_rels_mountains_id_idx" ON "payload_locked_documents_rels" USING btree ("mountains_id");
  CREATE INDEX "payload_locked_documents_rels_waypoints_id_idx" ON "payload_locked_documents_rels" USING btree ("waypoints_id");
  CREATE INDEX "payload_locked_documents_rels_gpx_files_id_idx" ON "payload_locked_documents_rels" USING btree ("gpx_files_id");
  CREATE INDEX "payload_locked_documents_rels_contacts_id_idx" ON "payload_locked_documents_rels" USING btree ("contacts_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "routes_aliases" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "routes" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "routes_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_routes_v_version_aliases" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_routes_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_routes_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "mountains_aliases" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "mountains" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "mountains_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_mountains_v_version_aliases" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_mountains_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_mountains_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "waypoints" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "waypoints_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_waypoints_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_waypoints_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "gpx_files" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "contacts_phones" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "contacts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "contacts_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_contacts_v_version_phones" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_contacts_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_contacts_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "routes_aliases" CASCADE;
  DROP TABLE "routes" CASCADE;
  DROP TABLE "routes_rels" CASCADE;
  DROP TABLE "_routes_v_version_aliases" CASCADE;
  DROP TABLE "_routes_v" CASCADE;
  DROP TABLE "_routes_v_rels" CASCADE;
  DROP TABLE "mountains_aliases" CASCADE;
  DROP TABLE "mountains" CASCADE;
  DROP TABLE "mountains_rels" CASCADE;
  DROP TABLE "_mountains_v_version_aliases" CASCADE;
  DROP TABLE "_mountains_v" CASCADE;
  DROP TABLE "_mountains_v_rels" CASCADE;
  DROP TABLE "waypoints" CASCADE;
  DROP TABLE "waypoints_rels" CASCADE;
  DROP TABLE "_waypoints_v" CASCADE;
  DROP TABLE "_waypoints_v_rels" CASCADE;
  DROP TABLE "gpx_files" CASCADE;
  DROP TABLE "contacts_phones" CASCADE;
  DROP TABLE "contacts" CASCADE;
  DROP TABLE "contacts_rels" CASCADE;
  DROP TABLE "_contacts_v_version_phones" CASCADE;
  DROP TABLE "_contacts_v" CASCADE;
  DROP TABLE "_contacts_v_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_routes_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_mountains_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_waypoints_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_gpx_files_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_contacts_fk";
  
  DROP INDEX "payload_locked_documents_rels_routes_id_idx";
  DROP INDEX "payload_locked_documents_rels_mountains_id_idx";
  DROP INDEX "payload_locked_documents_rels_waypoints_id_idx";
  DROP INDEX "payload_locked_documents_rels_gpx_files_id_idx";
  DROP INDEX "payload_locked_documents_rels_contacts_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "routes_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "mountains_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "waypoints_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "gpx_files_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "contacts_id";
  DROP TYPE "public"."enum_routes_kind";
  DROP TYPE "public"."enum_routes_route_status";
  DROP TYPE "public"."enum_routes_route_type";
  DROP TYPE "public"."enum_routes_difficulty_level";
  DROP TYPE "public"."enum_routes_provenance_source_type";
  DROP TYPE "public"."enum_routes_status";
  DROP TYPE "public"."enum__routes_v_version_kind";
  DROP TYPE "public"."enum__routes_v_version_route_status";
  DROP TYPE "public"."enum__routes_v_version_route_type";
  DROP TYPE "public"."enum__routes_v_version_difficulty_level";
  DROP TYPE "public"."enum__routes_v_version_provenance_source_type";
  DROP TYPE "public"."enum__routes_v_version_status";
  DROP TYPE "public"."enum_mountains_provenance_source_type";
  DROP TYPE "public"."enum_mountains_status";
  DROP TYPE "public"."enum__mountains_v_version_provenance_source_type";
  DROP TYPE "public"."enum__mountains_v_version_status";
  DROP TYPE "public"."enum_waypoints_type";
  DROP TYPE "public"."enum_waypoints_provenance_source_type";
  DROP TYPE "public"."enum_waypoints_status";
  DROP TYPE "public"."enum__waypoints_v_version_type";
  DROP TYPE "public"."enum__waypoints_v_version_provenance_source_type";
  DROP TYPE "public"."enum__waypoints_v_version_status";
  DROP TYPE "public"."enum_gpx_files_kind";
  DROP TYPE "public"."enum_contacts_category";
  DROP TYPE "public"."enum_contacts_provenance_source_type";
  DROP TYPE "public"."enum_contacts_status";
  DROP TYPE "public"."enum__contacts_v_version_category";
  DROP TYPE "public"."enum__contacts_v_version_provenance_source_type";
  DROP TYPE "public"."enum__contacts_v_version_status";`)
}
