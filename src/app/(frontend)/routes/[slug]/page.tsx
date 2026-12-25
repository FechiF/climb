import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ClimbMapLoader } from '@/map/components/ClimbMapLoader'
import { getRoutePack } from '@/map/data/getRoutePack'

type Props = { params: Promise<{ slug: string }> }

export default async function RouteMapPage({ params }: Props) {
  const { slug } = await params
  const pack = await getRoutePack(slug)
  if (!pack) notFound()

  return (
    <main>
      <div className="px-4 pt-4">
        <Link href="/" className="underline">
          Home
        </Link>
        <h1 className="text-xl font-semibold">{pack.route.name}</h1>
        {/* A full page load on purpose: the offline page has its own root layout. */}
        <a
          className="inline-flex min-h-11 items-center underline"
          href={`/offline?route=${pack.route.slug}&save=1`}
        >
          Save for offline
        </a>
      </div>
      <ClimbMapLoader pack={pack} />
    </main>
  )
}
