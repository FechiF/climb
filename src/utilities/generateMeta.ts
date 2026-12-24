import type { Metadata } from 'next'

import type { Media, Page, Post, Config } from '../payload-types'

import { mergeOpenGraph } from './mergeOpenGraph'
import { getServerSideURL } from './getURL'

const getImageURL = (image?: Media | Config['db']['defaultIDType'] | null): string => {
  const serverUrl = getServerSideURL()
  const fallback = `${serverUrl}/website-template-OG.webp`

  if (!image || typeof image !== 'object' || !('url' in image)) {
    return fallback
  }

  const imageUrl = image.url

  if (typeof imageUrl !== 'string' || !imageUrl) {
    return fallback
  }

  // Payload may return an absolute URL or a relative upload path.
  return imageUrl.startsWith('http')
    ? imageUrl
    : `${serverUrl}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`
}

export const generateMeta = async (args: {
  doc: Partial<Page> | Partial<Post> | null
}): Promise<Metadata> => {
  const { doc } = args

  const ogImage = getImageURL(doc?.meta?.image)

  const title = doc?.meta?.title
    ? `${doc.meta.title} | Payload Website Template`
    : 'Payload Website Template'

  const description = doc?.meta?.description || ''

  return {
    description,
    openGraph: mergeOpenGraph({
      description,
      images: [
        {
          url: ogImage,
        },
      ],
      title,
      url: Array.isArray(doc?.slug) ? doc.slug.join('/') : '/',
    }),
    title,
  }
}
