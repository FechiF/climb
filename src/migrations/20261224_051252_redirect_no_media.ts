import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "redirects_rels" DROP CONSTRAINT "redirects_rels_media_fk";
  
  DROP INDEX "redirects_rels_media_id_idx";
  ALTER TABLE "redirects_rels" DROP COLUMN "media_id";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "redirects_rels" ADD COLUMN "media_id" integer;
  ALTER TABLE "redirects_rels" ADD CONSTRAINT "redirects_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "redirects_rels_media_id_idx" ON "redirects_rels" USING btree ("media_id");`)
}
