// node scripts/fetch-map-assets.mjs : downloads map fonts and icons into public/map-assets
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const FROM = 'https://protomaps.github.io/basemaps-assets'
const FONTS = ['Noto Sans Regular', 'Noto Sans Medium', 'Noto Sans Italic']
// Latin (including ñ), accents and punctuation. Other scripts are not saved.
const RANGES = ['0-255', '256-511', '512-767', '7680-7935', '8192-8447', '8448-8703']

const files = [
  ...FONTS.flatMap((font) => RANGES.map((r) => [`fonts/${font}/${r}.pbf`, `fonts/${font}/${r}.pbf`])),
  ...['.json', '.png', '@2x.json', '@2x.png'].map((s) => [`sprites/v4/light${s}`, `sprites/light${s}`]),
]

for (const [from, to] of files) {
  const response = await fetch(`${FROM}/${encodeURI(from)}`)
  if (!response.ok) throw new Error(`${response.status} for ${from}`)
  const target = path.join('public', 'map-assets', to)
  await mkdir(path.dirname(target), { recursive: true })
  await writeFile(target, Buffer.from(await response.arrayBuffer()))
}
await writeFile(
  path.join('public', 'map-assets', 'index.json'),
  JSON.stringify(files.map(([, to]) => `/map-assets/${encodeURI(to)}`)),
)
console.log(`${files.length} files saved in public/map-assets`)
