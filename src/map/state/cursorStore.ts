/** Chart hover position. Changes many times a second, so it stays out of the URL and React context values. */
export function createCursorStore() {
  let value: number | null = null
  const listeners = new Set<() => void>()
  return {
    get: () => value,
    set(next: number | null) {
      if (next === value) return
      value = next
      listeners.forEach((listener) => listener())
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}
export type CursorStore = ReturnType<typeof createCursorStore>
