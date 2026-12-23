//plugins/ph-admin-areas/index.ts
import type { Plugin } from 'payload'
import { buildAdminAreaCollections, type PhAdminAreasOptions } from './collections'

export const phAdminAreasPlugin =
  (opts: PhAdminAreasOptions = {}): Plugin =>
  (config) => ({
    ...config,
    collections: [...(config.collections ?? []), ...buildAdminAreaCollections(opts)],
  })

export * from './collections'
export * from './coverageField'
export * from './geometry'
// export * from './ingest'
export * from './slugs'
