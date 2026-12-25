import { offlineRecordSchema, type OfflineRecord } from './record'

const DB = 'upm-climb'
const STORE = 'packs'

async function run<T>(mode: IDBTransactionMode, action: (s: IDBObjectStore) => IDBRequest<T>) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open(DB, 1)
    open.onupgradeneeded = () => open.result.createObjectStore(STORE, { keyPath: 'slug' })
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
  })
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      const request = action(tx.objectStore(STORE))
      // Resolve on commit, not on request success.
      tx.oncomplete = () => resolve(request.result)
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

export async function saveRecord(record: OfflineRecord) {
  await run('readwrite', (s) => s.put(offlineRecordSchema.parse(record)))
}

/** 'outdated' means saved by an older app version, or damaged. */
export async function loadRecord(slug: string): Promise<OfflineRecord | 'outdated' | null> {
  const raw = await run('readonly', (s) => s.get(slug))
  if (!raw) return null
  const parsed = offlineRecordSchema.safeParse(raw)
  return parsed.success ? parsed.data : 'outdated'
}

export async function listRecords(): Promise<OfflineRecord[]> {
  const all = await run('readonly', (s) => s.getAll())
  return all.flatMap((raw) => {
    const parsed = offlineRecordSchema.safeParse(raw)
    return parsed.success ? [parsed.data] : []
  })
}

export async function removeRecord(slug: string) {
  await run('readwrite', (s) => s.delete(slug))
}
