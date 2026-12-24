import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { Itinerary } from '@/payload-types'

type ItineraryEntry = NonNullable<Itinerary['entries']>[number]

const itineraryId = 4

const entries = [
  // DAY 1
  {
    day: 1,
    time: '02:30',
    kind: 'activity',
    activity: 'Assembly at Five Star bus terminal Cubao',
    placeName: 'Five Star Bus Terminal, Cubao',
  },
  {
    day: 1,
    time: '03:00',
    kind: 'depart',
    activity: 'ETD to Brgy. Saysain, Bagac, Bataan',
    placeName: 'Five Star Bus Terminal, Cubao',
  },
  {
    day: 1,
    time: '05:30',
    kind: 'arrive',
    activity: 'ETA at Balanga, jeep transfer',
    placeName: 'Balanga, Bataan',
  },
  {
    day: 1,
    time: '05:45',
    kind: 'depart',
    activity: 'ETD to Bagac, Bataan',
    placeName: 'Balanga, Bataan',
  },
  {
    day: 1,
    time: '06:30',
    kind: 'arrive',
    activity: 'ETA at Brgy. Saysain; Registration',
    placeName: 'Brgy. Saysain, Bagac, Bataan',
  },
  {
    day: 1,
    time: '07:00',
    kind: 'arrive',
    activity: 'ETA at jump-off / Kuya Rey’s house warm-up/stretching',
    placeName: 'Kuya Rey’s house',
  },
  {
    day: 1,
    time: '07:30',
    kind: 'activity',
    activity: 'Start trek',
  },
  {
    day: 1,
    time: '08:30',
    kind: 'arrive',
    activity: 'ETA Banayan river',
    placeName: 'Banayan River',
  },
  {
    day: 1,
    time: '09:15',
    kind: 'arrive',
    activity: 'ETA at open field/grassland',
    placeName: 'Open field / Grassland',
  },
  {
    day: 1,
    time: '11:00',
    kind: 'arrive',
    activity: 'ETA campsite; early lunch',
    placeName: 'Campsite',
  },
  {
    day: 1,
    time: '11:30',
    kind: 'activity',
    activity: 'Summit assault',
  },
  {
    day: 1,
    time: '15:00',
    kind: 'arrive',
    activity: 'ETA Pantingan peak',
    placeName: 'Pantingan Peak',
  },
  {
    day: 1,
    time: '15:15',
    kind: 'activity',
    activity: 'Start descent',
  },
  {
    day: 1,
    time: '18:00',
    kind: 'arrive',
    activity: 'ETA campsite; Set up camp; Prepare dinner',
    placeName: 'Campsite',
  },
  {
    day: 1,
    time: '19:30',
    kind: 'activity',
    activity: 'Dinner',
  },
  {
    day: 1,
    time: '20:00',
    kind: 'activity',
    activity: 'Socials',
  },
  {
    day: 1,
    time: '22:00',
    kind: 'activity',
    activity: 'Lights out',
  },

  // DAY 2
  {
    day: 2,
    time: '05:30',
    kind: 'activity',
    activity: 'Wake up call; prepare breakfast + packed lunch',
  },
  {
    day: 2,
    time: '06:45',
    kind: 'activity',
    activity: 'Break camp',
  },
  {
    day: 2,
    time: '07:00',
    kind: 'activity',
    activity: 'Orienteering / Bolo handling lecture',
  },
  {
    day: 2,
    time: '08:15',
    kind: 'activity',
    activity: 'Start trek',
  },
  {
    day: 2,
    time: '09:00',
    kind: 'arrive',
    activity: 'ETA grassy area, land nav',
    placeName: 'Grassy area',
  },
  {
    day: 2,
    time: '10:00',
    kind: 'activity',
    activity: 'Resume trek',
  },
  {
    day: 2,
    time: '11:00',
    kind: 'arrive',
    activity: 'ETA river',
    placeName: 'River',
  },
  {
    day: 2,
    time: '00:30',
    kind: 'arrive',
    activity: 'ETA jump-off / Lunch',
    placeName: 'Jump-off',
  },
  {
    day: 2,
    time: '13:00',
    kind: 'activity',
    activity: 'Lecture on Fire Building',
  },
  {
    day: 2,
    time: '14:00',
    kind: 'activity',
    activity: 'End of all lectures',
  },
  {
    day: 2,
    time: '14:30',
    kind: 'depart',
    activity: 'ETD to Balanga',
    placeName: 'Brgy. Saysain, Bagac, Bataan',
  },
  {
    day: 2,
    time: '15:30',
    kind: 'arrive',
    activity: 'ETA Balanga bus terminal',
    placeName: 'Balanga Bus Terminal',
  },
  {
    day: 2,
    time: '16:00',
    kind: 'depart',
    activity: 'ETD to Manila',
    placeName: 'Balanga Bus Terminal',
  },
  {
    day: 2,
    time: '19:00',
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

  if (existing.title !== 'Pantingan') {
    throw new Error(`Expected Pantingan (ID ${itineraryId}), found "${existing.title}".`)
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
  console.error('Pantingan import failed:', error)
  process.exitCode = 1
})
