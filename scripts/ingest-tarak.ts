import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { Itinerary } from '@/payload-types'

type ItineraryEntry = NonNullable<Itinerary['entries']>[number]

const itineraryId = 5

const entries = [
  // DAY 1 — Nov 25, 2023
  {
    day: 1,
    time: '01:00',
    kind: 'activity',
    activity: 'Assembly at Genesis Bus Station',
    placeName: 'Genesis Bus Station',
    notes: 'Make sure to be at NORTHBOUND station',
  },
  {
    day: 1,
    time: '02:00',
    kind: 'depart',
    activity: 'ETD from Genesis Bus Station',
    placeName: 'Genesis Bus Station',
  },
  {
    day: 1,
    time: '05:30',
    kind: 'arrive',
    activity: 'ETA Brgy. Alas-Asin, Mariveles, Bataan; Jeep to jump-off',
    placeName: 'Brgy. Alas-Asin, Mariveles, Bataan',
    notes: 'Waived registration',
  },
  {
    day: 1,
    time: '06:00',
    kind: 'arrive',
    activity: 'ETA Nanay Cording, Breakfast',
    placeName: 'Nanay Cording',
  },
  {
    day: 1,
    time: '06:30',
    kind: 'activity',
    activity: 'Start Trek',
  },
  {
    day: 1,
    time: '09:30',
    kind: 'arrive',
    activity: 'ETA Papaya River',
    placeName: 'Papaya River',
  },
  {
    day: 1,
    time: '12:30',
    kind: 'arrive',
    activity: 'ETA Ridge, Lunch, Make camp',
    placeName: 'Ridge',
  },
  {
    day: 1,
    time: '13:30',
    kind: 'activity',
    activity: 'Start ascent',
  },
  {
    day: 1,
    time: '14:00',
    kind: 'arrive',
    activity: 'ETA Tarak Peak',
    placeName: 'Tarak Peak',
  },
  {
    day: 1,
    time: '15:30',
    kind: 'arrive',
    activity: 'ETA El Saco peak, photo ops',
    placeName: 'El Saco Peak',
  },
  {
    day: 1,
    time: '17:00',
    kind: 'arrive',
    activity: 'Back at campsite, prepare dinner',
    placeName: 'Campsite',
  },
  {
    day: 1,
    time: '18:00',
    kind: 'activity',
    activity: 'Dinner',
  },
  {
    day: 1,
    time: '19:30',
    kind: 'activity',
    activity: 'Socials',
  },
  {
    day: 1,
    time: '21:00',
    kind: 'activity',
    activity: 'Lights out',
  },

  // DAY 2 — Nov 26, 2023
  {
    day: 2,
    time: '05:00',
    kind: 'activity',
    activity: 'Wake up; prep breakfast, packed lunch, break camp',
  },
  {
    day: 2,
    time: '07:00',
    kind: 'activity',
    activity: 'Lecture on Land Navigation',
    notes: 'Land nav/orienteering',
  },
  {
    day: 2,
    time: '09:00',
    kind: 'activity',
    activity: 'Start descent',
  },
  {
    day: 2,
    time: '11:00',
    kind: 'arrive',
    activity: 'ETA Papaya River; Lunch',
    placeName: 'Papaya River',
  },
  {
    day: 2,
    time: '23:30',
    kind: 'activity',
    activity: 'Resume descent',
  },
  {
    day: 2,
    time: '13:30',
    kind: 'arrive',
    activity: 'ETA Nanay Cording, BMC',
    placeName: 'Nanay Cording',
    notes: 'Ropework, firebuilding, bolo handling, river crossing',
  },
  {
    day: 2,
    time: '15:00',
    kind: 'activity',
    activity: 'Washup',
  },
  {
    day: 2,
    time: '16:00',
    kind: 'depart',
    activity: 'ETD Jeep to Mariveles Bus Station',
    placeName: 'Nanay Cording',
    notes: 'Strictly leave by 4pm',
  },
  {
    day: 2,
    time: '17:00',
    kind: 'depart',
    activity: 'ETD Mariveles Bus Station to Manila',
    placeName: 'Mariveles Bus Station',
  },
  {
    day: 2,
    time: '21:00',
    kind: 'arrive',
    activity: 'ETA Manila',
    placeName: 'Manila',
  },
] satisfies ItineraryEntry[]

async function main() {
  const payload = await getPayload({ config })

  const existing = await payload.findByID({
    collection: 'itineraries',
    id: itineraryId,
    depth: 0,
    overrideAccess: true,
    draft: false,
  })

  if (existing.title !== 'Tarak') {
    throw new Error(`Expected Tarak (ID ${itineraryId}), found "${existing.title}".`)
  }

  console.log(`Updating ${existing.title}...`)
  console.log(`Importing ${entries.length} entries...`)

  const updated = await payload.update({
    collection: 'itineraries',
    id: itineraryId,
    data: { entries },
    depth: 0,
    overrideAccess: true,
    draft: false,
  })

  console.log('Import completed.')
  console.log({
    id: updated.id,
    title: updated.title,
    entriesCount: updated.entries?.length ?? 0,
  })
}

main().catch((error) => {
  console.error('Tarak import failed:', error)
  process.exitCode = 1
})
