export type ParsedEntry = {
  day: number
  time: string
  kind: 'depart' | 'arrive' | 'activity'
  activity: string
  placeName?: string
  notes?: string
}

export type ParseResult = { entries: ParsedEntry[]; skipped: { line: number; text: string }[] }

type Column = 'day' | 'time' | 'kind' | 'activity' | 'placeName' | 'notes'

const HEADERS: Record<string, Column> = {
  day: 'day',
  time: 'time',
  kind: 'kind',
  activity: 'activity',
  activities: 'activity',
  place: 'placeName',
  'place name': 'placeName',
  location: 'placeName',
  notes: 'notes',
  remarks: 'notes',
}

const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*'
const DAY_HEADER = /^(?:day\s*(\d+)|(\d+)(?:st|nd|rd|th)\s+day\b)/i
const WEEKDAY = '\\(?(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\\)?'
const DATE_HEADER = new RegExp(
  `^\\(?${MONTH}\\.?\\s*\\d{1,2}(?:\\s*,?\\s*\\d{4})?\\)?(?:[\\s,–-]*${WEEKDAY})?(?:[\\s,–-]*day\\s*(\\d+).*)?$`,
  'i',
)

// 0230, 2300H, 4:00, 7:00pm, 09:00 PM, 12:00 NN. A range keeps its start.
const TIME = String.raw`(\d{1,2}:\d{2}|\d{4}|\d{3}(?=\s*(?:h|am|pm)\b)|\d{1,2}(?=\s*(?:am|pm|nn|mn)\b))\s*(?:(a\.?m\.?|p\.?m\.?|nn|mn|hrs?|h)(?![a-z]))?(?![\d:])`
const LINE = new RegExp(`^${TIME}(?:\\s*(?:-|–|—|to)\\s*${TIME})?[\\s:–—\\-]*(.*)$`, 'i')
// Two-column text where the time comes last: "Resume trek      1330"
const TRAILING = new RegExp(`^(.*[a-z)].*?)\\s{2,}${TIME}$`, 'i')

export function normalizeTime(raw: string, suffix = ''): string | null {
  let digits = raw.replace(':', '')
  if (digits.length < 3) digits += '00'
  if (digits.length < 3 || digits.length > 4) return null
  let hour = Number(digits.slice(0, -2))
  const minute = Number(digits.slice(-2))
  const mark = suffix.toLowerCase().replace(/\./g, '')

  if (mark === 'am' && hour === 12) hour = 0
  if (mark === 'pm' && hour < 12) hour += 12
  if (mark === 'mn' && hour === 12) hour = 0
  if (hour > 23 || minute > 59) return null

  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

function kindOf(activity: string): ParsedEntry['kind'] {
  if (/^(etd|depart(ed|ure)?)\b/i.test(activity)) return 'depart'
  if (/^(eta|arriv(e|ed|al))\b/i.test(activity)) return 'arrive'
  return 'activity'
}

/** Splits one delimited line, honoring CSV quotes. */
function split(line: string, delimiter: string): string[] {
  const cells: string[] = []
  let cell = ''
  let quoted = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (char === '"' && quoted && line[i + 1] === '"') {
      cell += '"'
      i++
    } else if (char === '"' && (quoted || !cell.trim())) quoted = !quoted
    else if (char === delimiter && !quoted) {
      cells.push(cell.trim())
      cell = ''
    } else cell += char
  }
  cells.push(cell.trim())

  return cells
}

const cellsOf = (line: string, delimiter: string) =>
  split(delimiter === '|' ? line.trim().replace(/^\||\|$/g, '') : line, delimiter)

/** A table is recognized by a header row naming at least Time and Activity. */
function findHeader(lines: string[]) {
  for (let index = 0; index < lines.length; index++) {
    for (const delimiter of ['\t', '|', ',', ';']) {
      if (!lines[index].includes(delimiter)) continue
      const columns = cellsOf(lines[index], delimiter).map(
        (cell) => HEADERS[cell.toLowerCase().replace(/\*/g, '').trim()],
      )
      if (columns.includes('time') && columns.includes('activity')) {
        return { index, delimiter, columns }
      }
    }
  }
  return null
}

export function parseEntries(text: string): ParseResult {
  const lines = text.replace(/\u00a0/g, ' ').split(/\r\n|\r|\n/)
  const header = findHeader(lines)
  const entries: ParsedEntry[] = []
  const skipped: ParseResult['skipped'] = []
  let day = 1
  let dates = 0
  let numbered = false
  let last: ParsedEntry | undefined
  let pending: { line: number; text: string; time: string } | undefined

  lines.forEach((source, index) => {
    if (!source.trim() || index === header?.index) return
    const skip = () => skipped.push({ line: index + 1, text: source.trim() })
    let line = source.trim().replace(/^~\s*/, '')

    let row: Partial<Record<Column, string>> | undefined
    if (header && index > header.index && line.includes(header.delimiter)) {
      if (/^[\s|:-]+$/.test(line)) return // Markdown separator row
      row = {}
      const cells = cellsOf(source, header.delimiter)
      for (const [i, column] of header.columns.entries()) if (column) row[column] = cells[i] ?? ''

      const rowDay = row.day?.match(/\d+/)
      if (rowDay) day = Number(rowDay[0])
      line = `${row.time ?? ''} ${row.activity ?? ''}`.trim()
    } else {
      // Without a header, tabs and pipes are only spacing between time and activity.
      line = line.replace(/^\||\|$/g, '').replace(/[\t|]/g, '  ').trim()
    }

    const dayHeader = line.match(DAY_HEADER)
    if (pending && (dayHeader || DATE_HEADER.test(line))) {
      skipped.push(pending)
      pending = undefined
    }
    if (dayHeader) {
      day = Number(dayHeader[1] ?? dayHeader[2])
      numbered = true
      last = undefined
      return
    }
    const dateHeader = line.match(DATE_HEADER)
    if (dateHeader) {
      // "Day N" headings win over dates when both are used.
      if (dateHeader[1]) {
        day = Number(dateHeader[1])
        numbered = true
      } else if (!numbered) day = ++dates
      last = undefined
      return
    }

    let match = line.match(LINE)
    if (!match) {
      const end = line.match(TRAILING)
      if (end) match = [line, end[2], end[3], undefined, undefined, end[1]] as unknown as RegExpMatchArray
    }
    let time = match && normalizeTime(match[1], match[2] ?? match[4])
    let activity = (row ? row.activity : match?.[5])?.trim()

    // A time alone on its line belongs to the text on the next one.
    if (!row && time && !activity) {
      if (pending) skipped.push(pending)
      pending = { line: index + 1, text: line, time }
      return
    }
    if (pending && !match) {
      time = pending.time
      activity = line
    } else if (pending) skipped.push(pending)
    pending = undefined

    if (time && activity) {
      const stated = row?.kind?.toLowerCase()
      last = {
        day,
        time,
        kind: stated === 'depart' || stated === 'arrive' ? stated : kindOf(activity),
        activity,
        ...(row?.placeName && { placeName: row.placeName }),
        ...(row?.notes && { notes: row.notes }),
      }
      entries.push(last)
      // An end time has no field of its own, so keep it where a person can see it.
      if (match?.[3]) last.notes = [last.notes, `Source: ${source.trim()}`].filter(Boolean).join('\n')
    } else if (last && /^[-•*(]/.test(line)) {
      last.notes = [last.notes, line].filter(Boolean).join('\n')
    } else skip()
  })

  if (pending) skipped.push(pending)

  return { entries, skipped }
}

/** Literal <table> markup (view-source, chat exports) becomes tab-separated text. */
export function htmlTableToText(text: string): string {
  if (!/<table[\s>]/i.test(text)) return text
  const doc = new DOMParser().parseFromString(text, 'text/html')

  return Array.from(doc.querySelectorAll('tr'), (row) =>
    Array.from(row.querySelectorAll('th,td'), (cell) =>
      (cell.textContent ?? '').replace(/\s+/g, ' ').trim(),
    ).join('\t'),
  ).join('\n')
}
