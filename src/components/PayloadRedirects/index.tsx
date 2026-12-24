import type React from 'react'
import type { Page, Post } from '@/payload-types'

import { getCachedDocument } from '@/utilities/getDocument'
import { getCachedRedirects } from '@/utilities/getRedirects'
import { notFound, redirect } from 'next/navigation'

interface Props {
  disableNotFound?: boolean
  url: string
}

type RedirectDocument = Pick<Page, 'slug'> | Pick<Post, 'slug'>

const slugCollections = ['pages', 'posts'] as const

const PayloadRedirects: React.FC<Props> = async ({ disableNotFound, url }) => {
  const redirects = await getCachedRedirects()()

  const redirectItem = redirects.find((item) => item.from === url)

  if (redirectItem) {
    // Direct URL redirect.
    if (redirectItem.to?.url) {
      redirect(redirectItem.to.url)
    }

    const reference = redirectItem.to?.reference

    if (reference) {
      const collection = reference.relationTo
      const value = reference.value

      // Resolve referenced documents only from collections with public slugs.
      if (slugCollections.includes(collection as (typeof slugCollections)[number])) {
        const slug =
          typeof value === 'string'
            ? ((await getCachedDocument(collection, value)()) as RedirectDocument | null)?.slug
            : typeof value === 'object' && value !== null
              ? value.slug
              : undefined

        if (slug) {
          redirect(`${collection === 'pages' ? '' : `/${collection}`}/${slug}`)
        }
      }
    }
  }

  if (disableNotFound) return null

  notFound()
}

export default PayloadRedirects
