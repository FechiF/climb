'use client'

import { Button, useForm, useFormFields } from '@payloadcms/ui'
import { useMemo, useState } from 'react'
import { htmlTableToText, parseEntries } from '@/lib/stops/parseEntries'

export const PasteEntries = () => {
  const [text, setText] = useState('')
  const { addFieldRow } = useForm()
  const rowCount = useFormFields(([fields]) => fields.entries?.rows?.length ?? 0)
  const { entries, skipped } = useMemo(() => parseEntries(htmlTableToText(text)), [text])
  const hasDayZero = entries.some((entry) => entry.day < 1)

  const add = () => {
    entries.forEach((entry, i) => {
      const subFieldState = Object.fromEntries(
        Object.entries(entry).map(([key, value]) => [
          key,
          { value, initialValue: value, valid: true },
        ]),
      )
      addFieldRow({
        path: 'entries',
        schemaPath: 'itineraries.entries',
        rowIndex: rowCount + i,
        subFieldState,
      })
    })
    setText('')
  }

  return (
    <details style={{ marginBottom: 'var(--base)' }}>
      <summary style={{ cursor: 'pointer' }}>Paste entries from a report or spreadsheet</summary>

      <p id="paste-entries-help">
        One entry per line (0230 Assembly), under Day 1, Day 2 headings. Or a table whose header
        row has Time and Activity columns.
      </p>
      <textarea
        aria-label="Itinerary text to import"
        aria-describedby="paste-entries-help"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={8}
        style={{ width: '100%', fontFamily: 'monospace' }}
      />

      {text && (
        <div role="status">
          <p>
            {entries.length} entries found, {skipped.length} lines not imported.
          </p>
          {hasDayZero && <p>Day 0 entries will fail validation: Day must be 1 or more.</p>}

          <div style={{ maxHeight: 300, overflow: 'auto' }}>
            <table style={{ width: '100%', textAlign: 'left' }}>
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Time</th>
                  <th>Kind</th>
                  <th>Activity</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry, i) => (
                  <tr key={i}>
                    <td>{entry.day}</td>
                    <td>{entry.time}</td>
                    <td>{entry.kind}</td>
                    <td>{entry.activity}</td>
                    <td style={{ whiteSpace: 'pre-line' }}>{entry.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {skipped.length > 0 && (
            <ul>
              {skipped.map((s) => (
                <li key={s.line}>
                  Line {s.line}: {s.text}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <Button buttonStyle="secondary" disabled={!entries.length} onClick={add} type="button">
        Add {entries.length} entries
      </Button>
    </details>
  )
}
