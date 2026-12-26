import { describe, expect, it } from 'vitest'
import { pickItinerary, toContacts } from '../../src/map/data/extras'

describe('itinerary and contacts', () => {
  const docs = [{ title: 'old', startDate: '2026-01-01' }, { title: 'next', startDate: '2027-01-09' }]
  it('prefers the next climb', () => expect(pickItinerary(docs, '2026-12-26')?.title).toBe('next'))
  it('falls back to the latest', () => expect(pickItinerary(docs, '2028-01-01')?.title).toBe('next'))
  it('hides private numbers without sign-in and consent', () => {
    const c = [{ name: 'Guide', category: 'guide', isPrivateIndividual: true, consentOn: '2026-01-01' }]
    expect(toContacts(c, false).length).toBe(0)
    expect(toContacts(c, true).length).toBe(1)
    expect(toContacts([{ ...c[0], consentOn: null }], true).length).toBe(0)
  })
})
