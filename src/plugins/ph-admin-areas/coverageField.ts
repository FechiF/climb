//plugins/ph-admin-areas/coverageField.ts
import { APIError, Where, type CollectionSlug, type Field, type FieldHook } from 'payload'
import { resolveSlugs, type AreaLevel, type AreaSlugs } from './slugs'

type Ref = string | number | { id: string | number } | null | undefined
const idOf = (v: Ref): string | number | undefined =>
  (v && typeof v === 'object' ? v.id : v) ?? undefined

const DEEPEST_FIRST: AreaLevel[] = ['barangay', 'locality', 'province', 'region']

export type CoverageOptions = {
  name?: string
  label?: string
  slugs?: Partial<AreaSlugs>
}

/**
 * Validates that each row's levels belong to each other, fills ancestors from the
 * deepest selected level, drops duplicates, and writes a "Benguet; Ifugao" summary.
 */
const normalizeHook =
  (s: AreaSlugs, summaryName: string): FieldHook =>
  async ({ value, siblingData, req }) => {
    if (!Array.isArray(value)) return value
    const seen = new Set<string>()
    const rows: Record<string, unknown>[] = []
    const names: string[] = []

    for (const [i, row] of value.entries()) {
      const deepest = DEEPEST_FIRST.find((l) => idOf(row[l]) != null)
      if (!deepest) continue

      // depth 1 populates the parent docs (id + name via defaultPopulate)
      const doc: any = await req.payload.findByID({
        collection: s[deepest] as CollectionSlug,
        id: idOf(row[deepest])!,
        depth: 1,
        req,
      })

      const ancestors: Partial<Record<AreaLevel, Ref>> = {
        barangay: { locality: doc.locality, province: doc.province, region: doc.region },
        locality: { province: doc.province, region: doc.region },
        province: { region: doc.region },
        region: {},
      }[deepest]

      for (const l of DEEPEST_FIRST.slice(DEEPEST_FIRST.indexOf(deepest) + 1)) {
        const picked = idOf(row[l])
        if (picked != null && String(picked) !== String(idOf(ancestors[l]))) {
          throw new APIError(
            `Area ${i + 1}: selected ${l} does not contain the selected ${deepest}. Re-select the ${l} or clear the lower levels.`,
            400,
            undefined,
            true,
          )
        }
      }

      const key = `${deepest}:${doc.id}`
      if (seen.has(key)) continue
      seen.add(key)

      rows.push({
        ...row,
        barangay: null,
        locality: null,
        province: null,
        region: null,
        ...Object.fromEntries(Object.entries(ancestors).map(([k, v]) => [k, idOf(v) ?? null])),
        [deepest]: doc.id,
      })
      names.push(
        deepest === 'region' || deepest === 'province'
          ? doc.name
          : (doc.province?.name ?? doc.locality?.name ?? doc.name),
      )
    }

    siblingData[summaryName] = [...new Set(names)].join('; ')
    return rows
  }

export function administrativeCoverageFields(opts: CoverageOptions = {}): Field[] {
  const s = resolveSlugs(opts.slugs)
  const name = opts.name ?? 'administrativeCoverage'
  const summaryName = `${name}Summary`
  const sib = (siblingData: unknown, k: string) => idOf((siblingData as Record<string, Ref>)?.[k])

  return [
    {
      name,
      type: 'array',
      label: opts.label ?? 'Administrative coverage',
      labels: { singular: 'Area', plural: 'Areas' },
      admin: {
        description:
          'Every LGU / protected area this applies to. Pick down to barangay where known; ' +
          'permits and fees can depend on any level. Add one row per area.',
      },
      hooks: { beforeChange: [normalizeHook(s, summaryName)] },
      fields: [
        // Retained in the database, populated automatically by normalizeHook.
        {
          name: 'region',
          type: 'relationship',
          relationTo: s.region as CollectionSlug,
          admin: {
            condition: () => false,
          },
        },
        {
          name: 'province',
          type: 'relationship',
          relationTo: s.province as CollectionSlug,
          label: 'Province / District',
          admin: {
            description: 'Select the province or administrative district.',
          },
        },
        {
          name: 'locality',
          type: 'relationship',
          relationTo: s.locality as CollectionSlug,
          label: 'City / Municipality',
          admin: { condition: (_, sd) => Boolean(sib(sd, 'region')) },
          // province is optional (e.g. City of Isabela has none): fall back to region
          filterOptions: ({ siblingData }): Where | true => {
            const province = sib(siblingData, 'province')
            const region = sib(siblingData, 'region')
            if (province) return { province: { equals: province } }
            return region ? { region: { equals: region } } : true
          },
        },
        {
          name: 'barangay',
          type: 'relationship',
          relationTo: s.barangay as CollectionSlug,
          label: 'Barangay / Protected area',
          admin: { condition: (_, sd) => Boolean(sib(sd, 'locality')) },
          filterOptions: ({ siblingData }): Where | true => {
            const locality = sib(siblingData, 'locality')
            return locality ? { locality: { equals: locality } } : true
          },
        },
        {
          name: 'origin',
          type: 'select',
          defaultValue: 'manual',
          options: ['manual', 'derived'],
          admin: { description: '"derived" = accepted from a GPX/summit suggestion.' },
        },
      ],
    },
    {
      name: summaryName,
      type: 'text',
      index: true,
      admin: { readOnly: true, position: 'sidebar' },
    },
  ]
}
