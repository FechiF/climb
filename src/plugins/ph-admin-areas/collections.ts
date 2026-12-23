//plugins/ph-admin-areas/collections.ts
import type { CollectionConfig, CollectionSlug, Field } from 'payload'
import { resolveSlugs, type AreaLevel, type AreaSlugs } from './slugs'

export type PhAdminAreasOptions = {
  slugs?: Partial<AreaSlugs>
  /** Default: public read, no writes (data is managed by the ingestion script). */
  access?: CollectionConfig['access']
  adminGroup?: string
}

const side = { position: 'sidebar' } as const

const identityFields: Field[] = [
  { name: 'name', type: 'text', required: true, index: true },
  {
    name: 'label',
    type: 'text',
    required: true,
    index: true,
    admin: { description: 'Disambiguated display name, e.g. "Poblacion, Bakun, Benguet"' },
  },
]

const metaFields: Field[] = [
  {
    name: 'pcode',
    type: 'text',
    required: true,
    unique: true,
    index: true,
    label: 'PCode (NAMRIA/OCHA)',
    admin: { ...side, readOnly: true },
  },
  {
    name: 'psgcCode',
    type: 'text',
    index: true,
    label: 'PSGC code (10-digit)',
    admin: { ...side, readOnly: true },
  },
  { name: 'areaSqKm', type: 'number', admin: { ...side, readOnly: true } },
  { name: 'isActive', type: 'checkbox', defaultValue: true, index: true, admin: side },
  { name: 'datasetVersion', type: 'text', admin: { ...side, readOnly: true } },
  {
    name: 'source',
    type: 'json',
    admin: { readOnly: true, description: 'Original properties from the source GeoJSON.' },
  },
]

export function buildAdminAreaCollections(opts: PhAdminAreasOptions = {}): CollectionConfig[] {
  const s = resolveSlugs(opts.slugs)
  const rel = (name: string, level: AreaLevel, label: string): Field => ({
    name,
    type: 'relationship',
    relationTo: s[level] as CollectionSlug,
    index: true,
    label,
  })

  const make = (
    level: AreaLevel,
    singular: string,
    plural: string,
    fields: Field[],
    cols: string[],
  ): CollectionConfig => ({
    slug: s[level],
    labels: { singular, plural },
    access: opts.access ?? {
      read: () => true,
      create: () => false,
      update: () => false,
      delete: () => false,
    },
    admin: {
      useAsTitle: 'label',
      group: opts.adminGroup ?? 'Reference data',
      defaultColumns: cols,
      listSearchableFields: ['label', 'name', 'pcode'],
    },
    // keeps populated relationships (e.g. in Mountains) small
    defaultPopulate: { name: true, label: true, pcode: true },
    fields: [...identityFields, ...fields, ...metaFields],
  })

  return [
    make('region', 'Region', 'Regions', [], ['label', 'pcode']),
    make(
      'province',
      'Province / District',
      'Provinces / Districts',
      [
        {
          name: 'type',
          type: 'select',
          required: true,
          index: true,
          options: ['province', 'district', 'special_geographic_area'],
          admin: {
            description: 'NCR has districts, not provinces. BARMM SGA is a pseudo-province.',
          },
        },
        rel('region', 'region', 'Region'),
      ],
      ['label', 'type', 'region'],
    ),
    make(
      'locality',
      'City / Municipality',
      'Cities / Municipalities',
      [
        {
          name: 'type',
          type: 'select',
          required: true,
          index: true,
          options: [
            'municipality',
            'component_city',
            'highly_urbanized_city',
            'independent_component_city',
            'special_geographic_area',
          ],
        },
        {
          name: 'isProvinceIndependent',
          type: 'checkbox',
          defaultValue: false,
          admin: {
            description: 'HUC / ICC: geographically inside the province, politically independent.',
          },
        },
        rel('region', 'region', 'Region'),
        rel('province', 'province', 'Province / District'),
      ],
      ['label', 'type', 'province'],
    ),
    make(
      'barangay',
      'Barangay',
      'Barangays',
      [
        {
          name: 'kind',
          type: 'select',
          required: true,
          index: true,
          defaultValue: 'barangay',
          options: ['barangay', 'non_administrative'],
          admin: {
            description:
              'non_administrative: national parks, forest/timber land, unclaimed areas, etc.',
          },
        },
        { name: 'sgaMember', type: 'checkbox', defaultValue: false },
        rel('region', 'region', 'Region'),
        rel('province', 'province', 'Province / District'),
        rel('locality', 'locality', 'City / Municipality'),
      ],
      ['label', 'kind', 'locality'],
    ),
  ]
}
