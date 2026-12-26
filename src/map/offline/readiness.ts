import { SHELL_CACHE, SHELL_PATH } from './shell'
import { openMaps } from './mapStore'
import { loadRecord } from './store'

export type Readiness = { ready: boolean; problems: string[]; persisted: boolean; mapSaved: boolean }

/** Checks what is actually on the device, not what we meant to save. */
export async function checkReadiness(slug: string): Promise<Readiness> {
  const problems: string[] = []
  const record = await loadRecord(slug)
  let mapSaved = false

  if (!record) problems.push('Climb information is not saved.')
  else if (record === 'outdated') problems.push('The saved copy is out of date. Save it again.')
  else {
    const cache = await caches.open(SHELL_CACHE)
    const needed = [SHELL_PATH, ...record.shellUrls]
    const found = await Promise.all(needed.map((u) => cache.match(u, { ignoreVary: true })))
    const missing = found.filter((response) => !response).length
    if (missing) problems.push(`${missing} app file(s) are missing. Save again.`)
    mapSaved = record.hasMap && (await openMaps(slug)) !== null
    if (record.hasMap && !mapSaved) problems.push('The offline map is missing or incomplete. Save again.')
  }
  if (!(await navigator.serviceWorker?.getRegistration())?.active) {
    problems.push('The offline service is not running.')
  }
  const persisted = (await navigator.storage?.persisted?.()) ?? false
  return { ready: problems.length === 0, problems, persisted, mapSaved }
}
