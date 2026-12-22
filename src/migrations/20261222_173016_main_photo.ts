import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "mountains" ADD COLUMN "main_photo_id" integer;
  ALTER TABLE "mountains" ADD COLUMN "thumbnail_id" integer;
  ALTER TABLE "_mountains_v" ADD COLUMN "version_main_photo_id" integer;
  ALTER TABLE "_mountains_v" ADD COLUMN "version_thumbnail_id" integer;
  ALTER TABLE "routes" ADD COLUMN "main_photo_id" integer;
  ALTER TABLE "routes" ADD COLUMN "thumbnail_id" integer;
  ALTER TABLE "_routes_v" ADD COLUMN "version_main_photo_id" integer;
  ALTER TABLE "_routes_v" ADD COLUMN "version_thumbnail_id" integer;
  ALTER TABLE "waypoints" ADD COLUMN "main_photo_id" integer;
  ALTER TABLE "waypoints" ADD COLUMN "thumbnail_id" integer;
  ALTER TABLE "waypoints_rels" ADD COLUMN "media_id" integer;
  ALTER TABLE "_waypoints_v" ADD COLUMN "version_main_photo_id" integer;
  ALTER TABLE "_waypoints_v" ADD COLUMN "version_thumbnail_id" integer;
  ALTER TABLE "_waypoints_v_rels" ADD COLUMN "media_id" integer;
  ALTER TABLE "mountains" ADD CONSTRAINT "mountains_main_photo_id_media_id_fk" FOREIGN KEY ("main_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "mountains" ADD CONSTRAINT "mountains_thumbnail_id_media_id_fk" FOREIGN KEY ("thumbnail_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_mountains_v" ADD CONSTRAINT "_mountains_v_version_main_photo_id_media_id_fk" FOREIGN KEY ("version_main_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_mountains_v" ADD CONSTRAINT "_mountains_v_version_thumbnail_id_media_id_fk" FOREIGN KEY ("version_thumbnail_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "routes" ADD CONSTRAINT "routes_main_photo_id_media_id_fk" FOREIGN KEY ("main_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "routes" ADD CONSTRAINT "routes_thumbnail_id_media_id_fk" FOREIGN KEY ("thumbnail_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_routes_v" ADD CONSTRAINT "_routes_v_version_main_photo_id_media_id_fk" FOREIGN KEY ("version_main_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_routes_v" ADD CONSTRAINT "_routes_v_version_thumbnail_id_media_id_fk" FOREIGN KEY ("version_thumbnail_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "waypoints" ADD CONSTRAINT "waypoints_main_photo_id_media_id_fk" FOREIGN KEY ("main_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "waypoints" ADD CONSTRAINT "waypoints_thumbnail_id_media_id_fk" FOREIGN KEY ("thumbnail_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "waypoints_rels" ADD CONSTRAINT "waypoints_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_waypoints_v" ADD CONSTRAINT "_waypoints_v_version_main_photo_id_media_id_fk" FOREIGN KEY ("version_main_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_waypoints_v" ADD CONSTRAINT "_waypoints_v_version_thumbnail_id_media_id_fk" FOREIGN KEY ("version_thumbnail_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_waypoints_v_rels" ADD CONSTRAINT "_waypoints_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "mountains_main_photo_idx" ON "mountains" USING btree ("main_photo_id");
  CREATE INDEX "mountains_thumbnail_idx" ON "mountains" USING btree ("thumbnail_id");
  CREATE INDEX "_mountains_v_version_version_main_photo_idx" ON "_mountains_v" USING btree ("version_main_photo_id");
  CREATE INDEX "_mountains_v_version_version_thumbnail_idx" ON "_mountains_v" USING btree ("version_thumbnail_id");
  CREATE INDEX "routes_main_photo_idx" ON "routes" USING btree ("main_photo_id");
  CREATE INDEX "routes_thumbnail_idx" ON "routes" USING btree ("thumbnail_id");
  CREATE INDEX "_routes_v_version_version_main_photo_idx" ON "_routes_v" USING btree ("version_main_photo_id");
  CREATE INDEX "_routes_v_version_version_thumbnail_idx" ON "_routes_v" USING btree ("version_thumbnail_id");
  CREATE INDEX "waypoints_main_photo_idx" ON "waypoints" USING btree ("main_photo_id");
  CREATE INDEX "waypoints_thumbnail_idx" ON "waypoints" USING btree ("thumbnail_id");
  CREATE INDEX "waypoints_rels_media_id_idx" ON "waypoints_rels" USING btree ("media_id");
  CREATE INDEX "_waypoints_v_version_version_main_photo_idx" ON "_waypoints_v" USING btree ("version_main_photo_id");
  CREATE INDEX "_waypoints_v_version_version_thumbnail_idx" ON "_waypoints_v" USING btree ("version_thumbnail_id");
  CREATE INDEX "_waypoints_v_rels_media_id_idx" ON "_waypoints_v_rels" USING btree ("media_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "mountains" DROP CONSTRAINT "mountains_main_photo_id_media_id_fk";
  
  ALTER TABLE "mountains" DROP CONSTRAINT "mountains_thumbnail_id_media_id_fk";
  
  ALTER TABLE "_mountains_v" DROP CONSTRAINT "_mountains_v_version_main_photo_id_media_id_fk";
  
  ALTER TABLE "_mountains_v" DROP CONSTRAINT "_mountains_v_version_thumbnail_id_media_id_fk";
  
  ALTER TABLE "routes" DROP CONSTRAINT "routes_main_photo_id_media_id_fk";
  
  ALTER TABLE "routes" DROP CONSTRAINT "routes_thumbnail_id_media_id_fk";
  
  ALTER TABLE "_routes_v" DROP CONSTRAINT "_routes_v_version_main_photo_id_media_id_fk";
  
  ALTER TABLE "_routes_v" DROP CONSTRAINT "_routes_v_version_thumbnail_id_media_id_fk";
  
  ALTER TABLE "waypoints" DROP CONSTRAINT "waypoints_main_photo_id_media_id_fk";
  
  ALTER TABLE "waypoints" DROP CONSTRAINT "waypoints_thumbnail_id_media_id_fk";
  
  ALTER TABLE "waypoints_rels" DROP CONSTRAINT "waypoints_rels_media_fk";
  
  ALTER TABLE "_waypoints_v" DROP CONSTRAINT "_waypoints_v_version_main_photo_id_media_id_fk";
  
  ALTER TABLE "_waypoints_v" DROP CONSTRAINT "_waypoints_v_version_thumbnail_id_media_id_fk";
  
  ALTER TABLE "_waypoints_v_rels" DROP CONSTRAINT "_waypoints_v_rels_media_fk";
  
  DROP INDEX "mountains_main_photo_idx";
  DROP INDEX "mountains_thumbnail_idx";
  DROP INDEX "_mountains_v_version_version_main_photo_idx";
  DROP INDEX "_mountains_v_version_version_thumbnail_idx";
  DROP INDEX "routes_main_photo_idx";
  DROP INDEX "routes_thumbnail_idx";
  DROP INDEX "_routes_v_version_version_main_photo_idx";
  DROP INDEX "_routes_v_version_version_thumbnail_idx";
  DROP INDEX "waypoints_main_photo_idx";
  DROP INDEX "waypoints_thumbnail_idx";
  DROP INDEX "waypoints_rels_media_id_idx";
  DROP INDEX "_waypoints_v_version_version_main_photo_idx";
  DROP INDEX "_waypoints_v_version_version_thumbnail_idx";
  DROP INDEX "_waypoints_v_rels_media_id_idx";
  ALTER TABLE "mountains" DROP COLUMN "main_photo_id";
  ALTER TABLE "mountains" DROP COLUMN "thumbnail_id";
  ALTER TABLE "_mountains_v" DROP COLUMN "version_main_photo_id";
  ALTER TABLE "_mountains_v" DROP COLUMN "version_thumbnail_id";
  ALTER TABLE "routes" DROP COLUMN "main_photo_id";
  ALTER TABLE "routes" DROP COLUMN "thumbnail_id";
  ALTER TABLE "_routes_v" DROP COLUMN "version_main_photo_id";
  ALTER TABLE "_routes_v" DROP COLUMN "version_thumbnail_id";
  ALTER TABLE "waypoints" DROP COLUMN "main_photo_id";
  ALTER TABLE "waypoints" DROP COLUMN "thumbnail_id";
  ALTER TABLE "waypoints_rels" DROP COLUMN "media_id";
  ALTER TABLE "_waypoints_v" DROP COLUMN "version_main_photo_id";
  ALTER TABLE "_waypoints_v" DROP COLUMN "version_thumbnail_id";
  ALTER TABLE "_waypoints_v_rels" DROP COLUMN "media_id";`)
}
