import fs from 'node:fs'
import path from 'node:path'
import { chain } from 'stream-chain'
import { parser } from 'stream-json'
import { pick } from 'stream-json/filters/pick.js'
import { streamArray } from 'stream-json/streamers/stream-array.js'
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

const STAGES: AreaLevel[] = ['region', 'province', 'locality', 'barangay']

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
      // ADM2-level independent city (City of Isabela): no ADM3, no province
      if (t === 'independent_component_city' && !p.ADM3_PCODE)
        return {
          level: 'locality',
          type: t,
          pcode: p.ADM2_PCODE,
          name: clean(p.ADM2_EN),
          regionPcode: p.ADM1_PCODE,
          independent: true,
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

async function* readFeatures(file: string): AsyncGenerator<Feature> {
  const pipeline = chain([
    fs.createReadStream(file),
    parser(),
    pick({ filter: 'features' }),
    streamArray(),
  ])
  for await (const { value } of pipeline) yield value as Feature
}

async function forEachLimit<T>(it: AsyncIterable<T>, limit: number, fn: (x: T) => Promise<void>) {
  const running = new Set<Promise<void>>()
  for await (const item of it) {
    const p: Promise<void> = fn(item).finally(() => running.delete(p))
    running.add(p)
    if (running.size >= limit) await Promise.race(running)
  }
  await Promise.all(running)
}

export type IngestOptions = {
  dir: string
  slugs?: Partial<AreaSlugs>
  datasetVersion?: string
  concurrency?: number
  /** Mark rows absent from this dataset isActive=false. Off by default: never use with partial data. */
  retireMissing?: boolean
  log?: (msg: string) => void
}

export async function ingestAdminAreas(payload: Payload, opts: IngestOptions) {
  const s = resolveSlugs(opts.slugs)
  const log = opts.log ?? console.log
  const version = opts.datasetVersion ?? '2023-10-24'
  const limit = opts.concurrency ?? 8
  const pool = poolOf(payload)

  const reg: Record<AreaLevel, Map<string, Ref>> = {
    region: new Map(),
    province: new Map(),
    locality: new Map(),
    barangay: new Map(),
  }
  const stats: Record<string, Record<string, number>> = {}
  const problems: string[] = []
  const missingFiles: string[] = []
  const bump = (level: AreaLevel, k: string) =>
    ((stats[level] ??= {})[k] = (stats[level][k] ?? 0) + 1)

  // existing rows (idempotent re-runs, partial re-ingests)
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

  // geometry buffer
  let buf: { level: string; pcode: string; gj: string }[] = []
  let bufSize = 0
  const flushGeometry = async () => {
    if (!buf.length) return
    const b = buf
    buf = []
    bufSize = 0
    await pool.query(
      `INSERT INTO ${GEOMETRY_TABLE} (level, pcode, geom)
       SELECT t.level, t.pcode,
              ST_Multi(ST_CollectionExtract(ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON(t.gj), 4326)), 3))
         FROM unnest($1::text[], $2::text[], $3::text[]) AS t(level, pcode, gj)
       ON CONFLICT (level, pcode) DO UPDATE SET geom = EXCLUDED.geom`,
      [b.map((x) => x.level), b.map((x) => x.pcode), b.map((x) => x.gj)],
    )
  }

  const resolveFile = (aliases: string[]) =>
    aliases.map((a) => path.join(opts.dir, a)).find((f) => fs.existsSync(f))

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
        if (!c || c.level !== level) {
          if (!c && level === 'region') bump(level, 'unclassified') // counted once, in the first stage
          return
        }
        if (!c.pcode || !c.name) {
          bump(level, 'skipped')
          problems.push(`${path.basename(file)}: feature without pcode/name (${p.psgc_type})`)
          return
        }
        try {
          const region = c.regionPcode ? reg.region.get(c.regionPcode) : undefined
          const province = c.provincePcode ? reg.province.get(c.provincePcode) : undefined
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
          if (c.level !== 'region' && !region)
            problems.push(`${c.level} ${c.pcode}: unknown region ${c.regionPcode}`)

          const label =
            c.level === 'barangay'
              ? [c.name, locality?.name, province?.name].filter(Boolean).join(', ')
              : c.level === 'locality'
                ? [c.name, province?.name].filter(Boolean).join(', ')
                : c.name

          const data: Record<string, unknown> = {
            name: c.name,
            label,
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
      if (missingFiles.length) log(`! not retiring ${level}: some source files were missing`)
      else {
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

  return { stats, missingFiles, problems: problems.slice(0, 200), problemCount: problems.length }
}
