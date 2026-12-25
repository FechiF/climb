import path from 'node:path'
import type { CollectionConfig, Field } from 'payload'
import { isEditor } from '@/access'
import { readGpxFiles } from '@/access/routes'
import { restrictedField } from '@/fields'
import { processGpxUpload } from '@/hooks/processGpxUpload'
import { gpxSummaryFields, summarizeGpxUpload } from './summary'
import { setRecordedAt } from './recordedAt'
import { CLIMB_OBJECTIVES } from '@/lib/stops/objectives'

/** Computed by the hook only; values sent by API clients are discarded. */
const derived = (name: 'track' | 'profile' | 'stats' | 'timing'): Field => ({
  name,
  type: 'json',
  access: { create: () => false, update: () => false },
  admin: { readOnly: true },
})

export const GpxFiles: CollectionConfig = {
  slug: 'gpx-files',
  labels: { singular: 'GPX file', plural: 'GPX files' },
  access: { read: readGpxFiles, create: isEditor, update: isEditor, delete: isEditor },
  upload: {
    staticDir: path.resolve(process.env.UPLOAD_DIR ?? 'uploads', 'gpx'),
    // Browsers and tools disagree about the MIME type of .gpx; the parser is the real check.
    mimeTypes: ['application/gpx+xml', 'application/xml', 'text/xml', 'application/octet-stream'],
  },
  // Keep list queries and relationship pickers light: track data can be large.
  defaultPopulate: { filename: true, url: true, stats: true, track: true, profile: true },
  admin: { defaultColumns: ['filename', 'recordedOn', 'updatedAt'] },
  hooks: { beforeChange: [processGpxUpload, summarizeGpxUpload, setRecordedAt] },
  fields: [
    {
      name: 'kind',
      type: 'select',
      required: true,
      options: [
        { label: 'Recorded on the trail', value: 'recorded' },
        { label: 'Drawn or borrowed (not walked by UPM)', value: 'planned' },
      ],
    },
    {
      name: 'objective',
      type: 'select',
      options: [...CLIMB_OBJECTIVES],
      admin: {
        description: 'Climb objective. Only "Training Climb" allows lecture stops to be inferred.',
        condition: (data) => data?.kind === 'recorded',
      },
    },
    { name: 'recordedOn', type: 'date', admin: { description: 'Blank if unknown.' } },
    { name: 'recordedBy', type: 'text' },
    {
      name: 'route',
      type: 'relationship',
      relationTo: 'routes',
      index: true,
      admin: { description: 'Route walked. Used for stop filling and travel-time history.' },
    },
    restrictedField,
    derived('timing'),
    derived('stats'),
    derived('track'),
    derived('profile'),
    ...gpxSummaryFields,
    { name: 'recordedAt', type: 'date', admin: { readOnly: true } },
  ],
}
