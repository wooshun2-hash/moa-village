// How much is drawn, from everything down to a still picture: [tier, dots per point of the screen].
export const steps = [
  [2, 1.25],
  [2, 1],
  [1, 1],
  [1, 0.8],
  [1, 0.65],
  [0, 0.75],
]
const many = 40,
  // Longer than this between frames looks jerky, beyond `slow` it takes two steps at once, and
  // beyond `crawl` anything is better.
  smooth = 0.024,
  slow = 0.042,
  crawl = 0.05
// Watches how long frames take and calls `apply` with a lighter step when they come slowly.
// `settled` hears the number of the step that suits this machine.
export function createPace(apply, settled = () => {}) {
  let at = 0,
    auto = false,
    times = [],
    rest = 0,
    before = null,
    vain = 0,
    from = 0
  function go(n) {
    at = n
    times = []
    // The first frames after a change take longer and say nothing.
    rest = 0.5
    apply(steps[at])
  }
  function begin(n, watch) {
    auto = watch
    before = null
    vain = 0
    go(n)
  }
  return {
    get step() {
      return at
    },
    // `last` is where this machine ended up before. It tries one step more, in case it was just busy.
    start: (watch, last = 0) => begin(Math.max(0, Math.min(last, steps.length - 2) - 1), watch),
    still: () => begin(steps.length - 1, false),
    pause: () => (times = []),
    frame(seconds) {
      if (!auto) return
      if (rest > 0) return void (rest -= seconds)
      if (times.push(seconds) < many) return
      const middle = times.sort((a, b) => a - b)[many >> 1]
      times = []
      if (middle < smooth) {
        before = null
        vain = 0
        return settled(at)
      }
      if (middle < crawl) {
        // A screen that only shows thirty frames a second gains nothing by drawing less.
        if (before !== null && middle > before * 0.9) vain++
        else {
          vain = 0
          from = at
        }
        if (vain === 2) {
          auto = false
          settled(from)
          return go(from)
        }
      } else vain = 0
      before = middle
      // Only a machine that crawls has to do with a still picture.
      const end = steps.length - (middle < crawl ? 2 : 1)
      if (at < end) go(Math.min(end, at + (middle > slow ? 2 : 1)))
      else {
        auto = false
        settled(at)
      }
    },
  }
}
