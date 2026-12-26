/** Feeds maplibre-contour from a saved terrain file instead of the network. */
type TileReader = { getZxy(z: number, x: number, y: number): Promise<{ data: ArrayBuffer } | undefined> }

export function makeGetTile(reader: TileReader) {
  return async (url: string) => {
    const [z, x, y] = url.split('/').slice(-3).map(Number)
    const tile = await reader.getZxy(z, x, y)
    // Outside the saved area. Never substitute flat ground.
    if (!tile) throw new Error(`No saved terrain at ${z}/${x}/${y}`)
    return { data: new Blob([tile.data], { type: 'image/webp' }) }
  }
}
