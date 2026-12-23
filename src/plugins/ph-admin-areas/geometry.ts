//plugins/ph-admin-areas/geometry.ts
import { sql, type MigrateUpArgs } from '@payloadcms/db-postgres'
import type { CollectionSlug, Payload } from 'payload'
import type { Pool } from 'pg'
import { GEOMETRY_TABLE, resolveSlugs, type AreaSlugs } from './slugs'

type Db = MigrateUpArgs['db']

export const poolOf = (payload: Payload) => (payload.db as unknown as { pool: Pool }).pool

/** Call from the generated Payload migration. */
export async function createGeometryTable(db: Db) {
  await db.execute(sql`CREATE EXTENSION IF NOT EXISTS postgis`)
  await db.execute(
    sql.raw(`
    CREATE TABLE IF NOT EXISTS ${GEOMETRY_TABLE} (
      level    text NOT NULL CHECK (level IN ('region','province','locality','barangay')),
      pcode    text NOT NULL,
      geom     geometry(MultiPolygon, 4326) NOT NULL,
      centroid geometry(Point, 4326) GENERATED ALWAYS AS (ST_PointOnSurface(geom)) STORED,
      PRIMARY KEY (level, pcode)
    )`),
  )
  await db.execute(
    sql.raw(
      `CREATE INDEX IF NOT EXISTS ${GEOMETRY_TABLE}_geom_gix ON ${GEOMETRY_TABLE} USING GIST (geom)`,
    ),
  )
}

export async function dropGeometryTable(db: Db) {
  await db.execute(sql.raw(`DROP TABLE IF EXISTS ${GEOMETRY_TABLE}`))
}

/**
 * Suggest barangay-level coverage rows for a GeoJSON geometry (summit Point,
 * route LineString...). Suggestions only: boundaries are generalized.
 */
export async function suggestAreas(payload: Payload, geometry: object, slugs?: Partial<AreaSlugs>) {
  const s = resolveSlugs(slugs)
  const { rows } = await poolOf(payload).query<{ pcode: string; meters: number }>(
    `SELECT g.pcode,
            COALESCE(ST_Length(ST_Intersection(g.geom, q.geom)::geography), 0) AS meters
       FROM ${GEOMETRY_TABLE} g,
            (SELECT ST_SetSRID(ST_GeomFromGeoJSON($1), 4326) AS geom) q
      WHERE g.level = 'barangay' AND ST_Intersects(g.geom, q.geom)
      ORDER BY meters DESC`,
    [JSON.stringify(geometry)],
  )
  if (!rows.length) return []
  const meters = new Map(rows.map((r) => [r.pcode, Number(r.meters)]))
  const { docs } = await payload.find({
    collection: s.barangay as CollectionSlug,
    where: { pcode: { in: [...meters.keys()] } },
    pagination: false,
    depth: 0,
  })
  return docs
    .map((d: any) => ({
      barangay: d.id,
      label: d.label as string,
      meters: meters.get(d.pcode) ?? 0,
    }))
    .sort((a, b) => b.meters - a.meters)
}
