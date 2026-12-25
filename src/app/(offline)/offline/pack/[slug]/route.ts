import { getRoutePack } from '@/map/data/getRoutePack'

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const pack = await getRoutePack((await params).slug)
  const headers = { 'Cache-Control': 'private, no-store' }
  return pack
    ? Response.json(pack, { headers })
    : Response.json({ error: 'Not found' }, { status: 404, headers })
}
