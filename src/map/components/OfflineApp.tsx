'use client'

import { parseAsString, useQueryState } from 'nuqs'
import { useCallback, useEffect, useRef, useState } from 'react'
import { workerUrl } from '../core/protocols'
import { routePackSchema, type RoutePack } from '../data/schema'
import type { LocalMaps } from '../offline/mapManifest'
import { downloadMaps, openMaps, removeMaps } from '../offline/mapStore'
import { checkReadiness, type Readiness } from '../offline/readiness'
import { cacheShell, collectShellUrls, registerWorker } from '../offline/shell'
import { listRecords, loadRecord, removeRecord, saveRecord } from '../offline/store'
import type { OfflineRecord } from '../offline/record'
import { ClimbInfo } from './ClimbInfo'
import { ClimbMapLoader } from './ClimbMapLoader'

export function OfflineApp() {
  const [slug] = useQueryState('route', parseAsString)
  return slug ? <SavedRoute key={slug} slug={slug} /> : <SavedList />
}

function SavedList() {
  const [records, setRecords] = useState<OfflineRecord[] | null>(null)
  useEffect(() => {
    listRecords().then(setRecords, () => setRecords([]))
  }, [])

  return (
    <main className="p-4">
      <h1 className="text-xl font-semibold">Saved climbs</h1>
      {records?.length === 0 && <p>Nothing saved on this device yet.</p>}
      <ul>
        {records?.map((r) => (
          <li key={r.slug}>
            <a className="block min-h-11 py-2 underline" href={`/offline?route=${r.slug}`}>
              {r.pack.route.name} (saved {new Date(r.savedAt).toLocaleDateString('en-PH')})
            </a>
          </li>
        ))}
      </ul>
      <a href="/" className="underline">
        Home (needs a connection)
      </a>
    </main>
  )
}

function SavedRoute({ slug }: { slug: string }) {
  const [save, setSave] = useQueryState('save', parseAsString)
  const [pack, setPack] = useState<RoutePack | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [readiness, setReadiness] = useState<Readiness | null>(null)
  const [message, setMessage] = useState('Loading…')
  const [maps, setMaps] = useState<LocalMaps | null | undefined>(undefined)
  const [mapNote, setMapNote] = useState('')
  const hasMap = useRef(false)
  const wantsSave = useRef(save !== null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (wantsSave.current) {
        try {
          const response = await fetch(`/offline/pack/${encodeURIComponent(slug)}`, { cache: 'no-store' })
          if (!response.ok) throw new Error(response.status === 404 ? 'Route not found, or you are not signed in.' : `Server error ${response.status}`)
          const fresh = routePackSchema.parse(await response.json())
          try {
            const manifest = await downloadMaps(slug, (text) => !cancelled && setMessage(text))
            if (!manifest && !cancelled) setMapNote('No offline map has been built for this route.')
          } catch (error) {
            // The route information is still worth saving.
            console.error('[offline map]', error)
            if (!cancelled) setMapNote(`The map was not updated. ${(error as Error).message}`)
          }
          const opened = await openMaps(slug)
          if (!cancelled) {
            hasMap.current = opened !== null
            setMaps(opened)
            setMessage('Saving…')
            setPack(fresh)
          }
          return
        } catch (error) {
          wantsSave.current = false
          console.error('[offline]', error)
          if (!cancelled) setMessage(`Could not fetch a new copy. ${(error as Error).message}`)
        }
      }
      const record = await loadRecord(slug)
      if (cancelled) return
      if (!record || record === 'outdated') {
        setMessage(record ? 'The saved copy is out of date. Save it again online.' : 'This route is not saved on this device.')
        return
      }
      const opened = await openMaps(slug)
      if (cancelled) return
      setMaps(opened)
      setPack(record.pack)
      setSavedAt(record.savedAt)
      setReadiness(await checkReadiness(slug))
      setMessage((m) => (m === 'Loading…' ? '' : m))
    }
    load().catch((error) => !cancelled && setMessage(String(error)))
    return () => {
      cancelled = true
    }
  }, [slug])

  // Runs once the map has rendered (or failed), so its files have been requested.
  const onMapSettled = useCallback(async () => {
    if (!wantsSave.current || !pack) return
    wantsSave.current = false
    try {
      await registerWorker()
      await navigator.storage?.persist?.()
      const shellUrls = await cacheShell(collectShellUrls([workerUrl()]))
      const now = new Date().toISOString()
      await saveRecord({ slug, savedAt: now, shellUrls, pack, hasMap: hasMap.current })
      setSavedAt(now)
      setReadiness(await checkReadiness(slug))
      setMessage('')
      await setSave(null)
    } catch (error) {
      console.error('[offline]', error)
      setMessage(`Saving failed. ${(error as Error).message}`)
    }
  }, [pack, slug, setSave])

  async function remove() {
    await removeRecord(slug)
    await removeMaps(slug)
    location.assign('/offline')
  }

  return (
    <main>
      <div className="px-4 pt-4">
        <a href="/offline" className="underline">
          Saved climbs
        </a>
        <h1 className="text-xl font-semibold">{pack?.route.name ?? slug}</h1>
        <div role="status" data-testid="offline-status">
          {message && <p>{message}</p>}
          {readiness?.ready && <p className="font-semibold">Ready offline</p>}
          {readiness?.problems.map((p) => <p key={p}>{p}</p>)}
          {readiness && <p>{readiness.mapSaved ? 'Offline map saved' : 'No offline map on this device'}</p>}
          {mapNote && <p>{mapNote}</p>}
          {readiness?.ready && !readiness.persisted && (
            <p className="text-sm">The browser may delete this copy if storage runs low.</p>
          )}
        </div>
        {savedAt && (
          <p className="text-sm">Saved {new Date(savedAt).toLocaleString('en-PH')}. Information may have changed since.</p>
        )}
        <div className="flex gap-3 py-2">
          <a className="inline-flex min-h-11 items-center rounded border px-3" href={`/offline?route=${slug}&save=1`}>
            {savedAt ? 'Update saved copy' : 'Save for offline'}
          </a>
          {savedAt && (
            <button type="button" className="min-h-11 rounded border px-3" onClick={remove}>
              Remove
            </button>
          )}
        </div>
      </div>
      {pack && maps !== undefined && (
        <>
          <ClimbMapLoader pack={pack} offlineMaps={maps} onSettled={onMapSettled} />
          <ClimbInfo pack={pack} />
        </>
      )}
    </main>
  )
}
