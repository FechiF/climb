'use client'

import { Button, useConfig, useField, useFormFields } from '@payloadcms/ui'
import { formatAdminURL } from 'payload/shared'
import React, { useEffect, useState } from 'react'
import {
  distanceM,
  isLngLat,
  spreadM,
  TOLERANCE_M,
  type LngLat,
  type PhotoPoint,
} from '@/utilities/photoLocation'

type Photo = PhotoPoint & { name: string; thumb?: string }
type MediaDoc = {
  id: number | string
  filename?: string
  location?: unknown
  sizes?: { thumbnail?: { url?: string | null } }
}

const format = ([lng, lat]: LngLat) => `${lat.toFixed(6)}, ${lng.toFixed(6)}`

export const PhotoLocationResolver: React.FC = () => {
  const { config } = useConfig()
  const { value: location, setValue } = useField<unknown>({ path: 'location' })
  const ids = useFormFields(([fields]) => {
    const value = fields.photos?.value
    return Array.isArray(value) ? value.join(',') : ''
  })
  const [result, setResult] = useState<{ ids: string; photos: Photo[]; failed?: boolean }>()

  const url = formatAdminURL({ apiRoute: config.routes.api, path: '/media' })

  useEffect(() => {
    if (!ids) return
    const controller = new AbortController()
    const query = new URLSearchParams({ 'where[id][in]': ids, depth: '0', limit: '50' })

    fetch(`${url}?${query}`, { credentials: 'include', signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(res.statusText)
        const { docs } = (await res.json()) as { docs: MediaDoc[] }
        const photos = ids.split(',').flatMap((id) => {
          const doc = docs.find((d) => String(d.id) === id)
          if (!doc || !isLngLat(doc.location)) return []
          return [
            {
              id: doc.id,
              point: doc.location,
              name: doc.filename ?? id,
              thumb: doc.sizes?.thumbnail?.url ?? undefined,
            },
          ]
        })
        setResult({ ids, photos })
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ ids, photos: [], failed: true })
      })

    return () => controller.abort()
  }, [ids, url])

  // Ignore results that belong to an earlier set of photos
  if (!ids || result?.ids !== ids) return null
  if (result.failed) return <p role="alert">Could not read the photo positions.</p>
  const { photos } = result
  if (!photos.length) return <p>None of these photos has GPS data.</p>

  const current = isLngLat(location) ? location : null
  const spread = spreadM(photos)
  const differs = current && photos.some((p) => distanceM(current, p.point) > TOLERANCE_M)

  let summary = 'Photo positions agree with the location.'
  if (spread > TOLERANCE_M) summary = `Conflict: photos are up to ${Math.round(spread)} m apart.`
  else if (differs) summary = 'Conflict: the location differs from the photo positions.'
  else if (!current) summary = 'Photo positions agree. The location is filled when you save.'

  return (
    <div style={{ marginBottom: 'var(--base)' }}>
      <p role="status">
        <strong>{summary}</strong>
      </p>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {photos.map((p) => {
          const away = current ? distanceM(current, p.point) : null
          return (
            <li
              key={p.id}
              style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}
            >
              {p.thumb && <img src={p.thumb} alt="" width={48} height={48} />}
              <span>
                {p.name}
                <br />
                {format(p.point)}
                {away !== null && ` (${Math.round(away)} m from location)`}
              </span>
              <Button
                buttonStyle="secondary"
                size="small"
                disabled={away !== null && away < 1}
                onClick={() => setValue([...p.point])}
              >
                Use this position
              </Button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
