// lib/payload.ts
import 'server-only'

import { getPayload } from 'payload'
import config from '@payload-config'

let cachedPayload: ReturnType<typeof getPayload> | undefined

export const getPayloadClient = async () => {
  if (!cachedPayload) {
    cachedPayload = getPayload({ config })
  }

  return cachedPayload
}
