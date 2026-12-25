// Every sound is made on the spot, so there is nothing to download.
export function createSound(enabled) {
  let ctx, out, hiss, stream
  let nextBird = 0
  function ready() {
    if (!enabled() || !window.AudioContext) return false
    if (!ctx) {
      ctx = new AudioContext()
      out = ctx.createDynamicsCompressor()
      const volume = ctx.createGain()
      volume.gain.value = 0.55
      out.connect(volume).connect(ctx.destination)
      hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const data = hiss.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    if (ctx.state === 'suspended') ctx.resume()
    return true
  }
  // A note that glides from one pitch to another while it fades.
  function tone(from, to, length, volume, { at = 0, type = 'sine', attack = 0.004 } = {}) {
    const t = ctx.currentTime + at
    const osc = ctx.createOscillator(),
      gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(from, t)
    osc.frequency.exponentialRampToValueAtTime(to, t + length)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(volume, t + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
    osc.connect(gain).connect(out)
    osc.start(t)
    osc.stop(t + length + 0.02)
  }
  function rustle(pitch, length, volume, { at = 0, q = 1, type = 'bandpass' } = {}) {
    const t = ctx.currentTime + at
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain()
    source.buffer = hiss
    filter.type = type
    filter.frequency.value = pitch
    filter.Q.value = q
    gain.gain.setValueAtTime(volume, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
    source.connect(filter).connect(gain).connect(out)
    source.start(t, Math.random() * 0.5)
    source.stop(t + length)
  }
  const wobble = (n, by = 0.08) => n * (1 - by + Math.random() * by * 2)
  const sounds = {
    click() {
      tone(wobble(620, 0.03), 880, 0.07, 0.1)
      rustle(3200, 0.02, 0.05)
    },
    // A wooden knock with a small bounce after it.
    place() {
      tone(wobble(230), 120, 0.13, 0.5, { type: 'triangle' })
      rustle(1500, 0.05, 0.25)
      tone(520, 780, 0.12, 0.13, { at: 0.07 })
    },
    build() {
      for (const at of [0, 0.11, 0.24]) {
        tone(wobble(310), 180, 0.08, 0.32, { at, type: 'triangle' })
        rustle(2300, 0.04, 0.24, { at })
      }
      tone(660, 990, 0.16, 0.11, { at: 0.3 })
    },
    erase() {
      tone(520, 150, 0.16, 0.18)
      rustle(900, 0.18, 0.17, { q: 0.6 })
    },
    door() {
      tone(wobble(170), 210, 0.18, 0.09, { type: 'triangle', attack: 0.05 })
      rustle(700, 0.08, 0.2, { at: 0.02 })
      tone(150, 90, 0.1, 0.24, { at: 0.13, type: 'triangle' })
    },
    unwrap() {
      rustle(3800, 0.35, 0.22, { q: 0.4 })
      ;[523, 659, 784, 1047, 784, 1047].forEach((f, i) => {
        tone(f, f, 0.42, 0.16, { at: 0.08 + i * 0.11, type: 'triangle' })
        tone(f * 2, f * 2, 0.3, 0.05, { at: 0.08 + i * 0.11 })
      })
    },
    praise() {
      ;[784, 988, 1319].forEach((f, i) => tone(f, f, 0.3, 0.12, { at: i * 0.08 }))
    },
  }
  const ground = {
    grass: () => rustle(wobble(1100), 0.1, 0.1, { q: 0.7 }),
    path: () => rustle(wobble(2100), 0.07, 0.11, { q: 1.2 }),
    wood() {
      tone(wobble(150), 90, 0.08, 0.17, { type: 'triangle' })
      rustle(wobble(900), 0.04, 0.09)
    },
  }
  const chirp = () => {
    const f = 2300 + Math.random() * 1500,
      count = 2 + Math.floor(Math.random() * 4)
    for (let i = 0; i < count; i++)
      tone(f * (1 + 0.12 * (i % 2)), f * 1.25, 0.09, 0.022, { at: i * 0.13, attack: 0.02 })
  }
  const cricket = () => {
    for (let i = 0; i < 5; i++) tone(4300, 4250, 0.035, 0.012, { at: i * 0.055, attack: 0.008 })
  }
  return {
    play: (name) => ready() && sounds[name](),
    step: (surface) => ready() && ground[surface](),
    // Quiet life around whoever is walking: birds or crickets, and the river when it is near.
    around({ outdoors, night, water }) {
      const on = ctx && enabled() && outdoors && !document.hidden
      if (!on) {
        stream?.gain.setTargetAtTime(0, ctx.currentTime, 0.2)
        return
      }
      if (!stream) {
        const source = ctx.createBufferSource(),
          filter = ctx.createBiquadFilter()
        stream = ctx.createGain()
        source.buffer = hiss
        source.loop = true
        filter.type = 'lowpass'
        filter.frequency.value = 620
        stream.gain.value = 0
        source.connect(filter).connect(stream).connect(out)
        source.start()
      }
      stream.gain.setTargetAtTime(0.055 * Math.max(0, 1 - water / 11) ** 2, ctx.currentTime, 0.4)
      if (ctx.currentTime < nextBird) return
      nextBird = ctx.currentTime + (night ? 0.9 + Math.random() * 2 : 2.5 + Math.random() * 6)
      night ? cricket() : chirp()
    },
  }
}
