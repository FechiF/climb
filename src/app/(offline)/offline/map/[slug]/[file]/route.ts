import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import path from 'node:path'
import { Readable } from 'node:stream'
import { getRoutePack } from '@/map/data/getRoutePack'

const TYPES: Record<string, string> = {
  'manifest.json': 'application/json',
  'basemap.pmtiles': 'application/octet-stream',
  'terrain.pmtiles': 'application/octet-stream',
  'hazards.pmtiles': 'application/octet-stream',
}
const DIR = process.env.MAP_EXTRACT_DIR || path.join(process.cwd(), 'data', 'map-extracts')

type Context = { params: Promise<{ slug: string; file: string }> }

export async function GET(_request: Request, { params }: Context) {
  const { slug, file } = await params
  const notFound = new Response('Not found', { status: 404 })
  const type = TYPES[file]
  if (!type) return notFound
  // Same access rules as the route: a map area can reveal where a restricted trail is.
  const pack = await getRoutePack(slug)
  if (!pack) return notFound

  const full = path.join(DIR, pack.route.slug, file)
  const info = await stat(full).catch(() => null)
  if (!info) return notFound
  return new Response(Readable.toWeb(createReadStream(full)) as ReadableStream, {
    headers: {
      'Content-Type': type,
      'Content-Length': String(info.size),
      'Cache-Control': 'private, no-store',
    },
  })
}
