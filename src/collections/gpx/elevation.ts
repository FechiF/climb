/** Tune these against routes with trusted figures. */
const STEP_M = 15 // resampling interval
const WINDOW = 2 // samples averaged on each side
const THRESHOLD_M = 3 // smaller ups and downs are treated as noise

/** `segments` hold [distance along segment in metres, elevation in metres] pairs. */
export function elevationMetrics(segments: [number, number][][]) {
  let gain = 0
  let loss = 0
  let highest = -Infinity

  for (const seg of segments) {
    if (seg.length < 2) continue
    for (const [, e] of seg) highest = Math.max(highest, e)

    const samples: number[] = []
    const length = seg[seg.length - 1][0]
    let i = 1
    for (let d = 0; d < length; d += STEP_M) {
      while (seg[i][0] < d) i++
      const [d0, e0] = seg[i - 1]
      const [d1, e1] = seg[i]
      samples.push(d1 === d0 ? e1 : e0 + ((e1 - e0) * (d - d0)) / (d1 - d0))
    }
    samples.push(seg[seg.length - 1][1])

    // The window shrinks at the ends so the first and last elevations are kept.
    const smooth = samples.map((_, k) => {
      const w = Math.min(WINDOW, k, samples.length - 1 - k)
      const part = samples.slice(k - w, k + w + 1)
      return part.reduce((a, b) => a + b, 0) / part.length
    })

    let ref = smooth[0]
    smooth.forEach((e, k) => {
      const diff = e - ref
      if (Math.abs(diff) < THRESHOLD_M && k !== smooth.length - 1) return
      if (diff > 0) gain += diff
      else loss -= diff
      ref = e
    })
  }

  if (highest === -Infinity) return null
  return {
    elevationGainM: Math.round(gain),
    elevationLossM: Math.round(loss),
    highestPointM: Math.round(highest),
  }
}
