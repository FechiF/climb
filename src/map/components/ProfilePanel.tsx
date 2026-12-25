'use client'

import { useMemo, useRef, useState, useSyncExternalStore, type PointerEvent } from 'react'
import {
  formatMinutes,
  segmentStats,
  totalDistance,
  valueAt,
} from '../data/segment'
import { useMapContext } from './MapContext'

const W = 1000
const H = 200
const DRAG_PX = 8

type Props = {
  from: number | null
  to: number | null
  onSelect(from: number | null, to: number | null): void
}

const km = (m: number) => (m / 1000).toFixed(2)

export function ProfilePanel({ from, to, onSelect }: Props) {
  const { pack, cursor } = useMapContext()
  const profile = pack.track?.profile
  const press = useRef<{ x: number; d: number } | null>(null)
  const [drag, setDrag] = useState<[number, number] | null>(null)

  const chart = useMemo(() => {
    if (!profile?.elevationM) return null
    const total = totalDistance(profile) || 1
    const min = profile.elevationM.reduce((a, b) => Math.min(a, b))
    const max = profile.elevationM.reduce((a, b) => Math.max(a, b))
    const y = (e: number) => H - 6 - ((e - min) / (max - min || 1)) * (H - 12)
    const line = profile.elevationM
      .map((e, i) => `${i ? 'L' : 'M'}${((profile.distanceM[i] / total) * W).toFixed(1)},${y(e).toFixed(1)}`)
      .join('')
    return { min, max, line }
  }, [profile])

  if (!profile) return null
  const total = totalDistance(profile)
  const x = (d: number) => (Math.min(Math.max(d, 0), total) / (total || 1)) * W

  const distanceAt = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    return Math.round(Math.min(Math.max((e.clientX - box.left) / box.width, 0), 1) * total)
  }

  const [a, b] = drag ?? [from, to]
  const stats = a !== null && b !== null ? segmentStats(profile, a, b) : null
  const whole = segmentStats(profile, 0, total)

  const commitInput = (which: 'from' | 'to', text: string) => {
    const value = text.trim() === '' ? null : Number(text)
    if (value !== null && !Number.isFinite(value)) return
    const metres = value === null ? null : Math.round(Math.min(Math.max(value * 1000, 0), total))
    onSelect(which === 'from' ? metres : from, which === 'to' ? metres : to)
  }

  return (
    <section aria-label="Elevation profile" className="px-4 py-3">
      <p className="text-sm">
        Whole route {km(total)} km
        {whole.gainM !== null && ` · ascent ${whole.gainM} m · descent ${whole.lossM} m`}
      </p>

      {chart ? (
        <>
          <p className="text-xs opacity-70">{Math.round(chart.max)} m</p>
          <svg
            data-testid="profile-chart"
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            className="h-36 w-full select-none"
            style={{ touchAction: 'pan-y' }}
            aria-label="Elevation against distance. Drag to select, or use the start and end fields."
            role="img"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              press.current = { x: e.clientX, d: distanceAt(e) }
            }}
            onPointerMove={(e) => {
              const d = distanceAt(e)
              cursor.set(d)
              if (press.current && Math.abs(e.clientX - press.current.x) > DRAG_PX) {
                setDrag([press.current.d, d])
              }
            }}
            onPointerUp={(e) => {
              const start = press.current
              press.current = null
              setDrag(null)
              if (!start) return
              const d = distanceAt(e)
              if (Math.abs(e.clientX - start.x) > DRAG_PX) onSelect(start.d, d)
              // Tap once for the start, again for the end, a third time to restart.
              else if (from !== null && to === null) onSelect(from, d)
              else onSelect(d, null)
            }}
            onPointerCancel={() => {
              press.current = null
              setDrag(null)
              cursor.set(null)
            }}
            onPointerLeave={() => cursor.set(null)}
          >
            {a !== null && b !== null && (
              <rect x={x(Math.min(a, b))} width={Math.abs(x(b) - x(a))} y={0} height={H} fill="#f59e0b" opacity={0.25} />
            )}
            <path d={chart.line} fill="none" stroke="#c2410c" strokeWidth={2} vectorEffect="non-scaling-stroke" />
            {[a, b].map((d, i) =>
              d === null ? null : (
                <line key={i} x1={x(d)} x2={x(d)} y1={0} y2={H} stroke="currentColor" strokeWidth={2} vectorEffect="non-scaling-stroke" />
              ),
            )}
            <CursorLine x={x} />
          </svg>
          <div className="flex justify-between text-xs opacity-70">
            <span>{Math.round(chart.min)} m · 0 km</span>
            <span>{km(total)} km</span>
          </div>
          <CursorReadout />
        </>
      ) : (
        <p className="text-sm">No elevation data for this track.</p>
      )}

      <div className="flex flex-wrap items-end gap-3 py-2">
        {(['from', 'to'] as const).map((which) => {
          const value = which === 'from' ? from : to
          return (
            <label key={which} className="flex flex-col text-sm">
              {which === 'from' ? 'Start (km)' : 'End (km)'}
              <input
                key={`${which}-${value}`}
                defaultValue={value === null ? '' : km(value)}
                inputMode="decimal"
                className="min-h-11 w-28 rounded border px-2 text-base"
                onBlur={(e) => {
                  if (e.target.value !== e.target.defaultValue) commitInput(which, e.target.value)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur()
                }}
              />
            </label>
          )
        })}
        {(from !== null || to !== null) && (
          <button type="button" className="min-h-11 rounded border px-3" onClick={() => onSelect(null, null)}>
            Clear
          </button>
        )}
      </div>

      <div data-testid="segment-stats" aria-live="polite">
        {stats ? (
          <>
            <p className="font-semibold">
              {km(stats.distanceM)} km
              {stats.gainM !== null && ` · ↑ ${stats.gainM} m · ↓ ${stats.lossM} m`}
              {stats.minutes !== null && ` · ${formatMinutes(stats.minutes)}`}
            </p>
            <p className="text-xs opacity-70">
              {stats.reverse ? 'Walking back toward the start. ' : ''}
              Naismith estimate of moving time: no rests, not calibrated to UPM climbs.
            </p>
          </>
        ) : (
          <p className="text-sm">{from !== null ? 'Now choose the end point.' : 'Drag on the chart to choose a segment.'}</p>
        )}
      </div>
    </section>
  )
}

/** Only these two re-render while hovering. */
function CursorLine({ x }: { x(d: number): number }) {
  const { cursor } = useMapContext()
  const d = useSyncExternalStore(cursor.subscribe, cursor.get, () => null)
  if (d === null) return null
  return <line x1={x(d)} x2={x(d)} y1={0} y2={H} stroke="#2563eb" strokeWidth={1} vectorEffect="non-scaling-stroke" />
}

function CursorReadout() {
  const { cursor, pack } = useMapContext()
  const d = useSyncExternalStore(cursor.subscribe, cursor.get, () => null)
  const profile = pack.track?.profile
  return (
    <p className="min-h-5 text-xs">
      {d !== null && profile?.elevationM
        ? `${km(d)} km · ${Math.round(valueAt(profile, profile.elevationM, d))} m`
        : ''}
    </p>
  )
}
