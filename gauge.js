// Shows how fast the village is drawn, for whoever puts ?fps in the address.
export function createGauge(read) {
  const box = document.createElement('pre')
  box.className = 'gauge'
  document.body.append(box)
  let since = 0,
    last = 0,
    before = 0,
    ticks = 0,
    longest = 0
  return (now) => {
    longest = Math.max(longest, last && now - last)
    last = now
    ticks++
    if (now - since < 1000) return
    box.textContent = describe(read(), { seconds: (now - since) / 1000, ticks, longest, before })
    before = read()?.frames ?? 0
    since = now
    ticks = longest = 0
  }
}
export function describe(stats, { seconds, ticks, longest, before }) {
  const fps = Math.round(ticks / seconds) + ' fps'
  if (!stats) return fps
  const { frames, step, steps, width, height, dots, calls, corners, gpu } = stats
  return [
    `${fps} · max ${Math.round(longest)} ms · drawn ${Math.round((frames - before) / seconds)}`,
    `step ${step + 1}/${steps} · ${width}×${height} (×${dots})`,
    `calls ${calls} · ${Math.round(corners / 1000)}k tri`,
    gpu,
  ].join('\n')
}
