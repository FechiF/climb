//plugins/ph-admin-areas/ingest.ts
import fs from 'node:fs'
import path from 'node:path'
import { pipeline } from 'node:stream'
import StreamJson from 'stream-json'
import Pick from 'stream-json/filters/Pick.js'
import StreamArray from 'stream-json/streamers/StreamArray.js'
import type { CollectionSlug, Payload } from 'payload'
import { poolOf } from './geometry'
import { GEOMETRY_TABLE, resolveSlugs, type AreaLevel, type AreaSlugs } from './slugs'

type Feature = {
  properties: Record<string, any>
  geometry: { type: string; coordinates: unknown } | null
}
type Ref = { id: string | number; name: string }

type Classified = {
  level: AreaLevel
  type: string
  pcode: string
  name: string
  regionPcode?: string
  provincePcode?: string
  localityPcode?: string
  independent?: boolean
}

export type IngestOptions = {
  /** Directory containing the better-gov GeoJSON files. */
  dir: string
  slugs?: Partial<AreaSlugs>
  datasetVersion?: string
  concurrency?: number
  /** Mark rows absent from this dataset isActive=false. Off by default: never use with partial data. */
  retireMissing?: boolean
  log?: (msg: string) => void
}

const STAGES: AreaLevel[] = ['region', 'province', 'locality', 'barangay']

/** Which files feed which levels. Parents are always ingested before children. */
const FILES: { aliases: string[]; levels: AreaLevel[] }[] = [
  { aliases: ['regions.geojson'], levels: ['region'] },
  { aliases: ['provinces.geojson'], levels: ['province'] },
  { aliases: ['unresolved.geojson'], levels: ['province', 'locality', 'barangay'] },
  { aliases: ['special_geographic_areas.geojson'], levels: ['province', 'locality'] },
  { aliases: ['municipalities.geojson', 'municipalitie.geojson'], levels: ['locality'] },
  { aliases: ['component_cities.geojson'], levels: ['locality'] },
  { aliases: ['highly_urbanized_cities.geojson'], levels: ['locality'] },
  { aliases: ['independent_component_cities.geojson'], levels: ['locality'] },
  { aliases: ['barangays.geojson'], levels: ['barangay'] },
  { aliases: ['non_administrative.geojson'], levels: ['barangay'] },
]

const LGU_TYPES = new Set([
  'municipality',
  'component_city',
  'highly_urbanized_city',
  'independent_component_city',
])

const clean = (n: string) => n.replace(/\s*\(not a province\)\s*$/i, '').trim()

/** Maps one source feature to a level + parent pcodes. Returns null for unknown types. */
function classify(p: Record<string, any>): Classified | null {
  const t = p.psgc_type as string

  switch (t) {
    case 'region':
      return { level: 'region', type: 'region', pcode: p.ADM1_PCODE, name: p.ADM1_EN }

    case 'province':
    case 'mm_district':
      return {
        level: 'province',
        type: t === 'province' ? 'province' : 'district',
        pcode: p.ADM2_PCODE,
        name: p.ADM2_EN,
        regionPcode: p.ADM1_PCODE,
      }

    case 'special_geographic_area':
      // The SGA itself (ADM2) is a pseudo-province; its children (ADM3) are pseudo-municipalities.
      return p.ADM3_PCODE
        ? {
            level: 'locality',
            type: t,
            pcode: p.ADM3_PCODE,
            name: p.ADM3_EN,
            regionPcode: p.ADM1_PCODE,
            provincePcode: p.ADM2_PCODE,
            independent: false,
          }
        : {
            level: 'province',
            type: t,
            pcode: p.ADM2_PCODE,
            name: p.ADM2_EN,
            regionPcode: p.ADM1_PCODE,
          }

    case 'barangay':
    case 'non_administrative':
      return {
        level: 'barangay',
        type: t === 'barangay' ? 'barangay' : 'non_administrative',
        pcode: p.ADM4_PCODE,
        name: p.ADM4_EN,
        regionPcode: p.ADM1_PCODE,
        provincePcode: p.ADM2_PCODE,
        localityPcode: p.ADM3_PCODE,
      }

    default:
      if (!LGU_TYPES.has(t)) return null

      // ADM2-level independent city (City of Isabela): no ADM3 and no province.
      if (t === 'independent_component_city' && !p.ADM3_PCODE) {
        return {
          level: 'locality',
          type: t,
          pcode: p.ADM2_PCODE,
          name: clean(p.ADM2_EN),
          regionPcode: p.ADM1_PCODE,
          independent: true,
        }
      }
      return {
        level: 'locality',
        type: t,
        pcode: p.ADM3_PCODE,
        name: p.ADM3_EN,
        regionPcode: p.ADM1_PCODE,
        provincePcode: p.ADM2_PCODE,
        independent: t === 'highly_urbanized_city' || t === 'independent_component_city',
      }
  }
}

/** Streams `features[]` from a (possibly huge) GeoJSON file without loading it into memory. */
async function* readFeatures(file: string): AsyncGenerator<Feature> {
  const stream = pipeline(
    fs.createReadStream(file),
    StreamJson.parser(),
    Pick.make({ filter: 'features' }),
    StreamArray.make(),
    () => {
      // Errors destroy the last stream, which makes the `for await` below throw.
    },
  )
  for await (const { value } of stream) yield value as Feature
}

/** Runs `fn` over an async iterable with bounded concurrency. */
async function forEachLimit<T>(it: AsyncIterable<T>, limit: number, fn: (x: T) => Promise<void>) {
  const running = new Set<Promise<void>>()
  for await (const item of it) {
    const p: Promise<void> = fn(item).finally(() => running.delete(p))
    running.add(p)
    if (running.size >= limit) await Promise.race(running)
  }
  await Promise.all(running)
}

export async function ingestAdminAreas(payload: Payload, opts: IngestOptions) {
  const s = resolveSlugs(opts.slugs)
  const log = opts.log ?? console.log
  const version = opts.datasetVersion ?? '2023-10-24'
  const limit = opts.concurrency ?? 8
  const pool = poolOf(payload)

  // pcode -> { id, name } per level. Doubles as the parent lookup for the next level.
  const reg: Record<AreaLevel, Map<string, Ref>> = {
    region: new Map(),
    province: new Map(),
    locality: new Map(),
    barangay: new Map(),
  }
  const stats: Record<string, Record<string, number>> = {}
  const problems: string[] = []
  const missingFiles: string[] = []

  const bump = (level: AreaLevel, key: string) => {
    const bucket = (stats[level] ??= {})
    bucket[key] = (bucket[key] ?? 0) + 1
  }

  // Load existing rows so re-runs update instead of duplicating.
  for (const level of STAGES) {
    const { docs } = await payload.find({
      collection: s[level] as CollectionSlug,
      pagination: false,
      depth: 0,
      select: { pcode: true, name: true } as never,
    })
    for (const d of docs as any[]) reg[level].set(d.pcode, { id: d.id, name: d.name })
    log(`${level}: ${docs.length} existing`)
  }

  // Geometry is batched into multi-row inserts.
  let buf: { level: string; pcode: string; gj: string }[] = []
  let bufSize = 0
  const flushGeometry = async () => {
    if (!buf.length) return
    const batch = buf
    buf = []
    bufSize = 0
    await pool.query(
      `INSERT INTO ${GEOMETRY_TABLE} (level, pcode, geom)
       SELECT t.level, t.pcode,
              ST_Multi(ST_CollectionExtract(ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON(t.gj), 4326)), 3))
         FROM unnest($1::text[], $2::text[], $3::text[]) AS t(level, pcode, gj)
       ON CONFLICT (level, pcode) DO UPDATE SET geom = EXCLUDED.geom`,
      [batch.map((x) => x.level), batch.map((x) => x.pcode), batch.map((x) => x.gj)],
    )
  }

  const resolveFile = (aliases: string[]) =>
    aliases.map((a) => path.join(opts.dir, a)).find((f) => fs.existsSync(f))

  const labelFor = (c: Classified, locality?: Ref, province?: Ref) => {
    if (c.level === 'barangay')
      return [c.name, locality?.name, province?.name].filter(Boolean).join(', ')
    if (c.level === 'locality') return [c.name, province?.name].filter(Boolean).join(', ')
    return c.name
  }

  for (const level of STAGES) {
    const seen = new Set<string>()
    let done = 0

    for (const f of FILES.filter((x) => x.levels.includes(level))) {
      const file = resolveFile(f.aliases)
      if (!file) {
        missingFiles.push(f.aliases[0])
        log(`! ${f.aliases[0]} not found, skipping for ${level}`)
        continue
      }

      await forEachLimit(readFeatures(file), limit, async (feat) => {
        const p = feat.properties
        const c = classify(p)

        if (!c) {
          if (level === 'region') bump(level, 'unclassified') // counted once, in the first stage
          return
        }
        if (c.level !== level) return

        if (!c.pcode || !c.name) {
          bump(level, 'skipped')
          problems.push(`${path.basename(file)}: feature without pcode/name (${p.psgc_type})`)
          return
        }

        try {
          const region = c.regionPcode ? reg.region.get(c.regionPcode) : undefined
          const province = c.provincePcode ? reg.province.get(c.provincePcode) : undefined
          // Barangays under an ADM2-level city (City of Isabela) have no ADM3: fall back to the ADM2 pcode.
          const locality =
            c.level === 'barangay'
              ? (reg.locality.get(c.localityPcode ?? '') ?? reg.locality.get(c.provincePcode ?? ''))
              : undefined

          if (c.level === 'barangay' && !locality) {
            bump(level, 'orphans')
            problems.push(
              `orphan barangay-level row ${c.pcode} (${c.name}): no locality ${c.localityPcode}`,
            )
          }
          if (c.level !== 'region' && !region) {
            problems.push(`${c.level} ${c.pcode}: unknown region ${c.regionPcode}`)
          }

          const data: Record<string, unknown> = {
            name: c.name,
            label: labelFor(c, locality, province),
            pcode: c.pcode,
            psgcCode: p.psgc_code ?? null,
            areaSqKm: p.AREA_SQKM ?? null,
            isActive: true,
            datasetVersion: version,
            source: p,
          }
          if (c.level !== 'region') data.region = region?.id ?? null
          if (c.level === 'province') data.type = c.type
          if (c.level === 'locality') {
            data.type = c.type
            data.isProvinceIndependent = Boolean(c.independent)
            data.province = province?.id ?? null
          }
          if (c.level === 'barangay') {
            data.kind = c.type
            data.sgaMember = Boolean(p.sga_member)
            data.province = province?.id ?? null
            data.locality = locality?.id ?? null
          }

          const existing = reg[level].get(c.pcode)
          const doc = existing
            ? await payload.update({
                collection: s[level] as CollectionSlug,
                id: existing.id,
                data: data as never,
                depth: 0,
              })
            : await payload.create({
                collection: s[level] as CollectionSlug,
                data: data as never,
                depth: 0,
              })

          bump(level, existing ? 'updated' : 'created')
          reg[level].set(c.pcode, { id: doc.id, name: c.name })
          seen.add(c.pcode)

          if (feat.geometry) {
            const gj = JSON.stringify(feat.geometry)
            buf.push({ level, pcode: c.pcode, gj })
            bufSize += gj.length
            if (buf.length >= 100 || bufSize > 20_000_000) await flushGeometry()
          }

          if (++done % 1000 === 0) log(`${level}: ${done}`)
        } catch (err) {
          bump(level, 'failed')
          problems.push(`${level} ${c.pcode}: ${(err as Error).message}`)
        }
      })
    }

    await flushGeometry()
    log(`${level}: ${JSON.stringify(stats[level] ?? {})}`)

    if (opts.retireMissing) {
      if (missingFiles.length) {
        log(`! not retiring ${level}: some source files were missing`)
      } else {
        const stale = [...reg[level].entries()]
          .filter(([pcode]) => !seen.has(pcode))
          .map(([, r]) => r.id)
        for (let i = 0; i < stale.length; i += 500) {
          await payload.update({
            collection: s[level] as CollectionSlug,
            where: { id: { in: stale.slice(i, i + 500) } },
            data: { isActive: false } as never,
            depth: 0,
          })
        }
        if (stale.length) log(`${level}: retired ${stale.length}`)
      }
    }
  }

  return {
    stats,
    missingFiles,
    problems: problems.slice(0, 200),
    problemCount: problems.length,
  }
}
