import { createBuilder, hints } from './builder.js'
import { around, ground, heightOf as mapHeight, nearest, tilt, twoFingers } from './mapview.js'
import { createLobby } from './lobby.js'
import { canSignIn, signIn, signOutAt, site } from './signin.js'
import { advance, bumps } from './walk.js'
import { sections, shelfAt, shelfOf, tabs } from './shelves.js'
import { createSound } from './sound.js'
import { createControl } from './control.js'
import { createPrep } from './prep.js'
import { createBoard, editorHtml, mostSlides, readyDeck, shrink, slideHtml } from './board.js'
import { clockText, createLesson, lessonName, remaining } from './lesson.js'
import { intoRiver, riverX } from './streets.js'
import {
  cellar,
  climb,
  floorHit,
  heightOf,
  over,
  planAt,
  standOf,
  under,
  stairPosition,
  samplePlans,
  isLot,
  layout,
  opening,
  convert,
  coords,
  blocked,
  onFloor,
  landing,
  touches,
  edge,
  vantage,
  finishAt,
  lookOf,
  mates,
  paintRoom,
  roomsOf,
  farWalls,
  frontDoor,
  hasEntrance,
  widthOf,
  wallPiece,
  coverWall,
  keepSkins,
} from './plan.js'
import { hanger, isSmall } from './fit.js'
import { demoHouses, modern, vacant } from './demo.js'
import './style.css'
import {
  createElement,
  Hammer,
  Footprints,
  Lock,
  CloudCheck,
  Settings,
  Volume2,
  VolumeX,
  Undo2,
  Redo2,
  Eraser,
  Plus,
  Minus,
  RotateCw,
  RotateCcw,
  ChevronUp,
  ChevronDown,
  Scan,
  House,
  Armchair,
  Trees,
  Lamp,
  Heart,
  Search,
  ChevronLeft,
  X,
  Check,
  Users,
  DoorOpen,
  ArrowUp,
  ArrowLeft,
  ArrowDown,
  ArrowRight,
  MapPin,
  Blocks,
  Move,
  Trash2,
  BrickWall,
  HousePlus,
  Camera,
  Square,
  Send,
  ArrowUpRight,
  Copy,
  CopyPlus,
  PaintRoller,
  PanelRightClose,
  PanelRightOpen,
  School,
  Gift,
  Palette,
  Flower2,
  Lightbulb,
  Sofa,
  Sparkles,
  Pointer,
  Ban,
  Fence,
  Map as MapIcon,
  Mail,
  Grid2X2,
  Shovel,
  KeyRound,
} from 'lucide'
import { styles, lookup, items, starter, plots, colors, part, home } from './catalog.js'
import { createHouses, createSaver } from './wire.js'
import { inReach, keepInYard, reach } from './yard.js'
import { createGauge } from './gauge.js'
const $ = (selector) => document.querySelector(selector)
const canvas = $('#game'),
  dialog = $('dialog')
// The village in 3D comes after the first page. Until then it does nothing when it is told something.
let fit,
  furnitureSolids,
  scene = null
const nothing = () => {}
const game = new Proxy(
  {},
  {
    get: (_, name) => (scene ? scene[name] : nothing),
    set: (_, name, v) => Reflect.set(scene, name, v),
  },
)
// Pictures of the things on the shelves, sixteen in a row each.
const strips = import.meta.glob('./shelf/*.webp', { eager: true, query: '?url', import: 'default' })
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const scenery = () =>
  import('./scenery.js').then((parts) => {
    ;({ fit, furnitureSolids } = parts)
    return parts.world
  })
const world = scenery().catch(() => wait(2500).then(scenery))
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('moa:' + key) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}
const forget = (key) => localStorage.removeItem('moa:' + key)
function store(key, v) {
  try {
    localStorage.setItem('moa:' + key, JSON.stringify(v))
  } catch {
    toast('이 기기에 저장할 공간이 부족해요')
  }
}
const route = new URLSearchParams(location.search)
const english = document.documentElement.lang === 'en'
const demo = route.has('demo')
const exteriorDemo = route.get('demo') === 'exterior'
const planDemo = exteriorDemo || route.get('demo') === 'plan'
if (demo) await world
const saveKey = exteriorDemo
  ? 'sample-exterior'
  : planDemo
    ? 'sample-plan'
    : demo
      ? 'sample-town'
      : 'home'
function twoStorey() {
  const h = modern()
  h.plans = samplePlans()
  h.facade = 11
  h.upperFacade = 0
  h.parts = h.parts.filter(
    (p) =>
      (p.z < 2.9 || p.x > 2 || p.x < -1.4) &&
      !stairPosition(h.plans[0].stair, p.x, p.z).riding &&
      !(p.x > 2 && p.z > 0 && p.x < 4) &&
      p.id !== 'extra24',
  )
  const couch = h.parts.find((p) => p.id === 'extra16')
  couch.x = -2.58
  couch.z = 2.17
  h.parts.push(
    part('garden16', -0.7, 3.42),
    part('garden16', 1.75, 3.42),
    part('garden72', 2.63, 4.24),
    ...starter(1)
      .parts.filter((p) => lookup[p.id].room !== 5 && p.x < -0.6)
      .map((p) => ({ ...p, level: 1 })),
  )
  return h
}
// Houses built before things kept clear of walls and of each other are put in order when opened.
const mend = (h) => (fit ? fit.tidy(h, true).house : h)
const saves = () =>
  demoHouses(read(saveKey, planDemo ? twoStorey() : demo ? modern() : vacant())).map(mend)
const s = {
  mine: home,
  // Plots whose house is still wrapped up. Only the owner and the teacher have the house itself.
  gifts: {},
  level: 0,
  walk: false,
  cut: false,
  grid: false,
  inside: null,
  yaw: 0.475,
  pitch: 0.56,
  // How much lower than usual the opened house is looked at.
  tilt: 0,
  zoom: 1,
  preview: null,
  houses: saves(),
  pos: { x: 0, z: 0 },
}
const own = () => s.houses[s.mine]
let names = {},
  code = '',
  nickname = '',
  host = false,
  members = [],
  joining = null,
  // The front page, the teacher's key while they look around, and a child picking a first plot.
  front = false,
  teacher = '',
  desk = {},
  deskAsked = false,
  choosing = null,
  // What the teacher set for the class, how far this device's clock is off, and the mail.
  lesson = null,
  skew = 0,
  letters = [],
  posted = new Map(),
  warned = null,
  socket,
  online = false,
  seq = 0,
  // Whether the village sends and takes only what changed. One from before a new version may not.
  light = false
let history = [],
  future = [],
  saved = read('favorites', []),
  sound = read('sound', true),
  mood = read('mood', 'day'),
  effects = read('effects', 'auto')
let tab = 1,
  style = -1,
  // The open shelf of each tab.
  shelf = { 1: 4 },
  // The shelves are put away to see more of the house.
  folded = false,
  // The shape and colours for the next window and door, once they differ from the common ones.
  brush = {},
  // The part of a window that the colours go to.
  tinted = 'c',
  query = '',
  tool = '',
  selection = null,
  // A part of the house that was tapped, such as one window.
  fixture = null,
  // The first lesson: which step a new builder is on.
  guide = null,
  calm = 0,
  variant = false
let near = home,
  toastTimer,
  saveStatus = '저장됨',
  walkingTo,
  drag,
  activeKeys = new Set()
const icons = [Heart, Hammer, Armchair, Trees, Lamp, PaintRoller]
const svg = (icon) => createElement(icon).outerHTML
const safe = (str) => String(str).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
function button(action, icon, label = '', title = label, cls = '', disabled = false) {
  return (
    '<button type="button" data-do="' +
    action +
    '" class="' +
    cls +
    '" title="' +
    safe(title) +
    '" aria-label="' +
    safe(title) +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    (icon ? svg(icon) : '') +
    label +
    '</button>'
  )
}
function toast(text) {
  $('#toast').textContent = text
  $('#toast').className = 'show'
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('#toast').className = ''), text.length > 30 ? 4500 : 2400)
}
const noises = createSound(() => sound)
// A slow machine need not find out anew each time how much it can draw.
let pace = read('pace', 0)
const setEffects = () =>
  game.setEffects(effects, pace, (n) => {
    if (n !== pace) store('pace', (pace = n))
  })
async function buildWorld() {
  const create = await world
  scene = create(canvas)
  game.setMood(mood)
  setEffects()
}
if (demo) await buildWorld()
const lobby = createLobby({ button, modal, safe, svg, read, store })
const builder = createBuilder({
  game,
  s,
  own,
  change,
  render,
  toast,
  lookFor,
  stamp,
  missDoor,
  outside: () => hanging(),
})
const klass = createLesson({
  button,
  modal,
  safe,
  nameOf: (id) => (id === -1 ? '선생님' : (names[id] ?? '친구')),
})
const tag = document.createElement('div')
tag.id = 'tag'
tag.innerHTML = '<b>끌어서 옮겨요</b>'
document.body.append(tag)
let held = null
function spot() {
  const on = !front && !s.walk && !s.design && selection?.item.room >= 0
  held = null
  if (on) {
    const { item, x, z, r, index } = selection
    const house = s.preview ?? own()
    const p = house.parts[index]
    const { y: lift, wall } = fit.rest(house, p)
    const size = fit.size(item.id, r, wall)
    const floor = fit.indoors(own(), p) ? 0.13 + standOf(p.level ?? 0) : 0.05
    held = {
      x: x + (size.x0 + size.x1) / 2,
      z: z + (size.z0 + size.z1) / 2,
      w: size.x1 - size.x0,
      d: size.z1 - size.z0,
      y: floor + (lift < 1.5 && !wall ? lift : 0),
      top: floor + lift + size.y1,
    }
  }
  game.spotlight(s.mine, held)
  tag.className = held && !selection.moved ? 'show' : ''
}
function follow() {
  if (!held) return
  const at = game.project(s.mine, held.x, held.top + 0.25, held.z)
  tag.style.transform = 'translate(-50%,-100%) translate(' + at.x + 'px,' + at.y + 'px)'
}
// A ceiling is chosen while looking up at it from inside the room. From above it would pass for
// a roof. The eye used for that is apart from the one that goes round the house.
const here = () => sections[tab]?.[shelf[tab] ?? 0]?.[0]
// Shelves whose cards are used on the plan of the house, seen from above, and the tool for each.
const buildingWith = { 방: 'pick', 창문: 'windows', 문: 'doors', 계단: 'stair' }
function lookUp() {
  const on =
    !front &&
    !s.walk &&
    !s.design &&
    !s.aerial &&
    !tool &&
    !fixture &&
    !!own()?.plans &&
    layout(planAt(own().plans, s.level)).cells.size > 0 &&
    (selection?.item.type === 'ceiling' || (!selection && !query && here() === '천장'))
  if (!on) s.gaze = null
  else if (s.gaze?.level !== s.level) {
    const at = vantage(planAt(own().plans, s.level), roomNow())
    const { x, z } = plots[s.mine]
    s.gaze = { level: s.level, pos: { x: x + at.x, z: z + at.z }, yaw: at.yaw, pitch: 0.3, zoom: 0.85 }
  }
}
const seen = () => (s.gaze ? { ...s, ...s.gaze, walk: true, inside: s.mine } : s)
function update() {
  s.near = s.design
    ? ['windows', 'doors', 'stair', 'erase'].includes(builder.tool)
    : tab !== 3 && !isLot(own())
  if (s.design) return builder.refresh()
  s.title = covered()
  if (!scene) return
  spot()
  if (hanging()) {
    if (builder.tool !== hanging()) builder.use(hanging())
    return builder.refresh()
  }
  game.refresh(seen())
  const box =
    !front && fixture && !['roof', 'wall'].includes(fixture.kind) && game.extent(s.mine, fixture.pick)
  game.overlay(s.mine, box ? [{ ...box, c: '#ffc83d' }] : [])
  game.draw(seen())
}
function sync() {
  if (!code) {
    store(saveKey, own())
    return
  }
  store(seat('pending', code, nickname), own())
  saveStatus = online ? '저장 중' : '재연결 대기'
  if (!online) return
  if (!light) send({ type: 'save', house: own(), seq: ++seq })
  else if (!saver.save(own())) allSaved()
}
function allSaved() {
  forget(seat('pending', code, nickname))
  saveStatus = '저장됨'
}
const saver = createSaver(send)
// Classmates whose box opens as soon as their house has arrived.
const unpacking = new Set()
const houses = createHouses({
  send,
  // First what is nearest to where we look.
  order: (ids) => {
    const at = s.walk ? s.pos : plots[s.mine]
    const far = (i) => Math.hypot(plots[i].x - at.x, plots[i].z - at.z)
    return ids.sort((a, b) => far(a) - far(b))
  },
  arrived: (id, house) => {
    s.houses[id] = house
    if (!unpacking.delete(id)) return
    s.gifts[id] = false
    if (house && !front) game.unwrap(id, 10)
  },
})
// The house on a plot as the village tells of it: all of it, or its mark.
function borrow({ id, house, v }) {
  if (house) houses.keep(id, house, v)
  return house ?? (v ? houses.want(id, v) : null)
}
// Things left without a spot by a new wall go away only when `clear` is set.
function change(made, clear = false, note = '') {
  const { house: h, lost } = fit.tidy(made, !clear)
  if (h.plans) h.plans = h.plans.map((p, i) => keepSkins(own().plans?.[i], p))
  if (h.plans && s.level && !s.design && !planAt(h.plans, s.level).edges.length) s.level = 0
  if (h.parts.length > 400 || h.walls.length > 50)
    return toast('가구와 소품은 400개, 칸막이는 50개까지 놓을 수 있어요')
  history.push(own())
  if (history.length > 60) history.shift()
  future = []
  s.houses[s.mine] = h
  sync()
  reset()
  render()
  feel(history.at(-1), h)
  if (guide !== null) learned(history.at(-1), h)
  const gone = lost ? '자리가 없는 물건 ' + lost + '개를 치웠어요. 실행 취소로 되돌릴 수 있어요' : ''
  if (note || gone) toast((note + ' ' + gone).trim())
}
// Let the hands know what changed: new and moved things hop, a new roof or wall shakes the house.
function feel(before, h) {
  const old = new Map(before.parts.map((p) => [JSON.stringify(p), p]))
  const fresh = h.parts.map((p, i) => [p, i]).filter(([p]) => !old.has(JSON.stringify(p)))
  const same = JSON.stringify({ ...before, parts: 0 }) === JSON.stringify({ ...h, parts: 0 })
  if (h.parts.length < before.parts.length || h.walls.length < before.walls.length)
    return noises.play('erase')
  noises.play(same && fresh.length ? 'place' : 'build')
  if (s.design) return
  if (!same) game.bounce(s.mine)
  else if (fresh.length < 4)
    for (const [p, i] of fresh)
      game.pop(s.mine, i, {
        x: p.x,
        y: standOf(p.level ?? 0),
        z: p.z,
        size: lookup[p.id].room === 5 ? 1.2 : 0.7,
      })
}
function reset() {
  selection = fixture = null
  s.preview = null
  tool = ''
  variant = false
}
function changeMode(walk) {
  guide = null
  leaveDesign()
  s.showcase = false
  s.level = 0
  if (!walk) {
    ;[tab, shelf[1]] = shelfAt('지붕')
    style = -1
    query = ''
    brush = {}
    folded = false
  }
  reset()
  s.aerial = false
  s.walk = walk
  s.cut = false
  s.grid = false
  s.inside = null
  s.zoom = 1
  s.yaw = walk ? 0 : 0.475
  s.pitch = walk ? -0.09 : 0.56
  walkingTo = null
  activeKeys.clear()
  if (walk) visit(s.mine)
  else {
    render()
  }
}
// Stickers a visitor can leave on a finished house. The room stores only the number.
const compliments = [
  [Palette, '색이 예뻐요'],
  [Flower2, '마당이 멋져요'],
  [Sofa, '방이 아늑해요'],
  [Lightbulb, '생각이 기발해요'],
  [Sparkles, '정성이 느껴져요'],
  [Heart, '여기 살고 싶어요'],
]
const praises = new Map()
const praisesOf = (i) => praises.get(i) ?? new Map()
function stick(id, by, kind) {
  if (!praises.has(id)) praises.set(id, new Map())
  if (kind === null) praises.get(id).delete(by)
  else praises.get(id).set(by, kind)
}
const me = () => (teacher ? -1 : s.mine)
// The teacher sees and praises houses that are still being built, too.
const finished = (i) => !!s.houses[i] && !isLot(s.houses[i]) && (!!teacher || !s.gifts[i])
const visitor = (by) => (by === -1 ? '선생님' : (names[by] ?? '친구'))
// Finished houses in the class that this visitor has not praised yet, nearest first.
function unpraised() {
  const from = plots[near] ?? plots[s.mine]
  const far = (i) => (plots[i].x - from.x) ** 2 + (plots[i].z - from.z) ** 2
  return plots
    .map((_, i) => i)
    .filter((i) => i !== me() && finished(i) && !praisesOf(i).has(me()))
    .sort((a, b) => far(a) - far(b))
}
function praiseCard(i) {
  const given = praisesOf(i)
  const own = i === me()
  const left = unpraised().filter((n) => n !== i)
  modal(
    own ? '받은 칭찬 ' + given.size : safe(names[i]) + '의 집 칭찬하기',
    (own && !given.size
      ? '<p>아직 받은 칭찬이 없어요. 친구들 집에 먼저 놀러 가 볼까요?</p>'
      : '<div class="praise">' +
        compliments
          .map(([icon, words], kind) => {
            const by = [...given].filter(([, k]) => k === kind).map(([v]) => visitor(v))
            const text =
              '<b>' + words + '</b>' + (by.length ? '<small>' + safe(by.join(', ')) + '</small>' : '')
            return own
              ? by.length
                ? '<div>' + svg(icon) + '<span>' + text + '</span></div>'
                : ''
              : '<button type="button" data-do="stick:' +
                  kind +
                  '" aria-pressed="' +
                  (given.get(me()) === kind) +
                  '">' +
                  svg(icon) +
                  '<span>' +
                  text +
                  '</span></button>'
          })
          .join('') +
        '</div>') +
      (left.length
        ? button(
            'nextHouse',
            Footprints,
            '다음 집 구경 가기 · ' + left.length + '곳 남음',
            '다음 집 구경 가기',
            'go',
          )
        : unpraised().length
          ? ''
          : '<p class="hint">지금 완성된 집은 모두 칭찬했어요!</p>'),
    'praises',
  )
  dialog.dataset.house = i
}
function titleFor(i) {
  if (isLot(s.houses[i])) return i === s.mine && !teacher ? '내 땅' : '빈 터'
  if (i === s.mine && !teacher) return demo && s.houses[i].wall === 1 ? '모던 하우스' : '내 집'
  if (names[i]) return names[i] + '의 집'
  return !s.houses[i] ? '빈 터' : styles[s.houses[i].wall] + ' 집'
}
// What the plate in front of a plot says.
s.sign = (i) => {
  const name = i === s.mine && !teacher ? nickname || names[i] : names[i]
  return name ? name + '의 집' : titleFor(i)
}
// The teacher's console stands to the left of the map, over the village itself.
const control = createControl($('#control'), {
  button,
  safe,
  nameOf: (i) => names[i],
  placeOf: (i) => plots[i].name,
})
// The slides of the first stage, and whatever else the teacher lays over the screens of the class.
let deck = null,
  presenting = false,
  greet = false,
  pinless = false
const pictures = new Map()
const slides = () => deck ?? readyDeck()
const pageNow = () => Math.min(lesson?.page ?? 0, slides().length - 1)
function pictureOf(id) {
  if (!pictures.has(id)) {
    pictures.set(id, null)
    send({ type: 'picture', id })
  }
  return pictures.get(id)
}
const prep = createPrep($('#prep'), {
  button,
  safe,
  picture: pictureOf,
  qr: () => lobby.qr(deskNow().link),
})
// Until building begins there is nothing on the map, so the teacher gets a page of their own.
const prepping = () => !!teacher && !front && lesson?.stage < 2
const board = createBoard($('#board'), { button, safe, picture: pictureOf })
// Whether the teacher has taken this child's screen: for the slides, to be looked at, or to lead.
const captive = () => {
  if (!code || teacher || choosing || front || !lesson) return null
  return lesson.stage < 2 ? 'slides' : lesson.hold
}
// Nothing of the village is drawn while a page lies over all of it, which spares the tablets.
const covered = () => front || prepping() || ['slides', 'lock'].includes(captive())
function drawBoard() {
  const by = captive()
  const show = by === 'slides' || (presenting && prepping())
  board.draw(
    show
      ? {
          slide: slides()[pageNow()],
          page: pageNow(),
          total: slides().length,
          teacher: !!teacher,
          name: nickname + ' · ' + plots[s.mine].name,
          online: members.filter((m) => m.online).length,
        }
      : by && { follow: by === 'follow' },
  )
  document.body.classList.toggle('along', by === 'follow')
  $('main').inert = $('#control').inert = show || !!by || prepping()
  if (by) {
    if (dialog.open) dialog.close()
    if (looking()) document.exitPointerLock()
    if (drag) canvas.onpointercancel({ pointerId: drag.pointer })
    document.activeElement?.blur()
    activeKeys.clear()
    walkingTo = null
  } else if (greet && !teacher && !choosing && !front && lesson?.stage > 1) {
    greet = false
    welcome()
  } else if (pinless && !teacher && !choosing && !front && lesson?.stage > 1 && !dialog.open) {
    pinless = false
    pinForm(true)
  }
}
// Writing the slides. What was changed goes to the class when the window closes.
let script = null
function editDeck(at) {
  if (at !== undefined) script.at = Math.min(Math.max(0, at), script.deck.length - 1)
  const top = $('.editor ol')?.scrollTop
  modal(
    '슬라이드 고치기',
    editorHtml(script.deck, script.at, { button, safe, picture: pictureOf }),
    'slides',
  )
  if (top !== undefined) $('.editor ol').scrollTop = top
  $('.editor ol .on')?.scrollIntoView({ block: 'nearest' })
}
function keepDraft() {
  if (!script) return
  const { deck: written, was, fresh } = script
  script = null
  if (JSON.stringify(written) === was) return
  for (const id of fresh)
    if (written.some((slide) => slide.pic === id)) send({ type: 'picture', id, data: pictures.get(id) })
  deck = JSON.stringify(written) === JSON.stringify(readyDeck()) ? null : written
  send({ type: 'deck', deck })
  toast(online ? '슬라이드를 저장했어요' : '연결이 끊겨서 슬라이드를 저장하지 못했어요')
  drawBoard()
  drawControl()
}
// The word of the closing comes late: by then the next window may be open.
dialog.addEventListener('close', () => dialog.open || keepDraft())
// Where the teacher looks, for the screens that go along, and the way there on such a screen.
let led = null,
  told = '',
  toldAt = 0,
  tellAt = 0
function lead(now) {
  if (!teacher || lesson?.hold !== 'follow' || front || now < tellAt) return
  tellAt = now + 120
  const aside = s.aerial ? ((besideMap() / 2) * mapHeight(screenNow())) / s.zoom / innerHeight : 0
  const short = (n) => Math.round(n * 1000) / 1000
  const view = {
    aerial: s.aerial,
    full: s.aerial && s.fullMap,
    showcase: s.showcase,
    inside: s.inside,
    level: s.level,
    near,
    x: short(s.pos.x + Math.cos(s.yaw) * aside),
    z: short(s.pos.z - Math.sin(s.yaw) * aside),
    yaw: short(s.yaw),
    pitch: short(s.pitch),
    zoom: short(s.zoom),
  }
  const text = JSON.stringify(view)
  // Again now and then, for a child who has just come back.
  if (text === told && now - toldAt < 3000) return
  told = text
  toldAt = now
  send({ type: 'view', view })
}
function goAlong(view) {
  const inside = view.inside !== null && s.houses[view.inside] ? view.inside : null
  // A house this child has not been given is looked at from the street.
  const barred = view.inside !== null && inside === null
  const place = {
    aerial: !!view.aerial,
    fullMap: !!view.full,
    showcase: !!view.showcase || barred,
    inside,
    level: inside === null ? 0 : view.level,
  }
  const at = barred ? plots[view.inside] : view
  const jump =
    !led ||
    !s.walk ||
    Object.keys(place).some((k) => s[k] !== place[k]) ||
    Math.hypot(s.pos.x - at.x, s.pos.z - at.z) > 12
  led = { ...view, x: at.x, z: at.z }
  if (!jump) return
  leaveDesign()
  reset()
  flight = mapped = null
  near = view.near
  Object.assign(s, place, { walk: true, cut: false, steady: place.aerial })
  Object.assign(s, { pos: { x: at.x, z: at.z }, yaw: led.yaw, pitch: led.pitch, zoom: led.zoom })
  if (place.fullMap) overview(true)
  else render()
}
function tagAlong(dt) {
  if (!led || s.fullMap) return
  const k = 1 - Math.exp(-9 * dt)
  const turn = Math.atan2(Math.sin(led.yaw - s.yaw), Math.cos(led.yaw - s.yaw))
  s.pos = { x: s.pos.x + (led.x - s.pos.x) * k, z: s.pos.z + (led.z - s.pos.z) * k }
  s.yaw += turn * k
  s.pitch += (led.pitch - s.pitch) * k
  s.zoom += (led.zoom - s.zoom) * k
  if (s.aerial) remap()
}
// Which of the console's small extras is unfolded.
let extra = null
let consoleOpen = read('console', innerHeight > 560 && innerWidth > 900)
const consoleShown = () =>
  !!teacher && !front && lesson?.stage > 1 && !(s.walk && !s.aerial && !s.showcase)
function drawControl() {
  const list = members.length ? new Set(members.filter((m) => m.online).map((m) => m.id)) : null
  control.draw(
    consoleShown() &&
      lesson && {
        code,
        locked: desk.locked,
        lesson: { ...lesson, now: 0 },
        left: remaining(lesson, skew),
        houses: Object.keys(names)
          .map(Number)
          .sort((a, b) => a - b)
          .map((id) => ({ id, done: !s.gifts[id] })),
        letters,
        online: (id) => list?.has(id),
        at: s.aerial && !s.fullMap ? spotted : null,
        open: consoleOpen,
        tool: extra,
      },
  )
  prep.draw(
    prepping() && {
      stage: lesson.stage,
      code,
      host: location.host,
      pupils: Object.keys(names).map((i) => ({
        id: i,
        name: names[i],
        online: !!list?.has(Number(i)),
      })),
      slide: slides()[pageNow()],
      page: pageNow(),
      total: slides().length,
      sheet: english ? 'worksheet-en' : 'worksheet',
    },
  )
  document.body.classList.toggle('commands', consoleShown() && consoleOpen)
  tick()
}
// How much of the screen the console covers, where there is room for both.
const besideMap = () => (consoleShown() && consoleOpen && innerWidth > 900 ? 330 : 0)
// Puts a place in the middle of what the console leaves free.
function inView({ x, z }) {
  const screen = screenNow()
  const aside = ((besideMap() / 2) * mapHeight(screen)) / s.zoom / screen.h
  return { x: x - Math.cos(s.yaw) * aside, z: z + Math.sin(s.yaw) * aside }
}
let spotted = null
function flyTo(i) {
  if (!s.aerial) overview()
  flight = mapped = null
  near = spotted = i
  Object.assign(s, { steady: false, fullMap: false, zoom: 2.1, pitch: 0.95, yaw: 0.24 })
  s.pos = inView(plots[i])
  render()
}
// The map as it was when the teacher went down to a house, to come back to with one press.
let perch = null
const leaveMap = (house) => {
  if (!s.aerial) return
  const { pos, yaw, pitch, zoom, fullMap } = s
  perch = { house, fullMap, view: { pos, yaw, pitch, zoom } }
}
function backToMap() {
  const house = near
  if (!perch) return flyTo(house)
  if (perch.fullMap) return overview(true)
  overview()
  near = spotted = house
  Object.assign(s, perch.view)
  // After a walk to other houses the map shows where one is now.
  if (house !== perch.house) s.pos = inView(plots[house])
  render()
}
function mapZoom() {
  const real = innerWidth / innerHeight,
    aspect = (innerWidth - besideMap()) / innerHeight
  return Math.max(33, 40 / real) / (lying() ? Math.max(94, 124 / aspect) : Math.max(124, 108 / aspect))
}
// The village is longer than it is wide, so on a wide screen the map lies on its side.
const lying = () => innerWidth > innerHeight * 1.2
const screenNow = () => ({ w: innerWidth, h: innerHeight })
// Where the map is on its way to after a turn of the wheel or a press of a button.
let flight = null
// Moves the map with the ground at one spot of the screen kept under the hand.
function steer(change, x = (innerWidth + besideMap()) / 2, y = innerHeight / 2, held) {
  const { pos, yaw, pitch, zoom } = around(s, change, screenNow(), x, y, held)
  Object.assign(s, { pos, yaw, pitch, zoom, steady: true, fullMap: false })
}
// More of the houses is drawn when they are near, but not anew at every move.
let mapped = null
function remap(now = false) {
  const far = s.zoom < 0.55
  const moved = !mapped || Math.hypot(mapped.x - s.pos.x, mapped.z - s.pos.z)
  if (!now && mapped && mapped.far === far && moved < 9) return game.draw(seen())
  if (now && mapped && mapped.far === far && moved < 0.1) return
  mapped = { ...s.pos, far }
  update()
}
function fly(change, x, y) {
  const { zoom = s.zoom, yaw = s.yaw } = { ...flight, ...change }
  flight = { zoom: Math.min(nearest, Math.max(mapZoom(), zoom)), yaw, x, y }
}
function spreadMap() {
  const at = [...fingers.values()]
  const move = twoFingers(pinch.at, at)
  pinch.at = at.map((p) => ({ ...p }))
  const flat = Math.abs(move.scale - 1) < 0.03 && Math.abs(move.turn) < 0.03
  const zoom = Math.min(nearest, Math.max(mapZoom(), s.zoom * move.scale))
  const pitch = s.pitch + (move.together && flat ? -move.up * 0.006 : 0)
  steer({ zoom, pitch, yaw: s.yaw + move.turn }, move.x, move.y)
}
// One moment of the flight, and of the keys that move the map.
function hover(dt) {
  let busy = false
  if (pinch?.at) {
    spreadMap()
    busy = true
  }
  if (flight) {
    const k = 1 - Math.exp(-13 * dt)
    const zoom = s.zoom * (flight.zoom / s.zoom) ** k,
      yaw = s.yaw + (flight.yaw - s.yaw) * k
    steer({ zoom, yaw }, flight.x, flight.y)
    if (Math.abs(flight.zoom / s.zoom - 1) < 0.003 && Math.abs(flight.yaw - s.yaw) < 0.002) flight = null
    busy = true
  }
  const has = (...keys) => Number(keys.some((k) => activeKeys.has(k)))
  const right = has('d', 'arrowright') - has('a', 'arrowleft'),
    ahead = has('w', 'arrowup') - has('s', 'arrowdown'),
    turn = has('q') - has('e'),
    lean = has('r') - has('f'),
    closer = has('+', '=') - has('-')
  if (right || ahead || turn || lean || closer) {
    flight = null
    const way = (22 * dt) / Math.sqrt(s.zoom)
    s.pos = {
      x: s.pos.x + (Math.cos(s.yaw) * right - Math.sin(s.yaw) * ahead) * way,
      z: s.pos.z - (Math.sin(s.yaw) * right + Math.cos(s.yaw) * ahead) * way,
    }
    steer({
      yaw: s.yaw + turn * 1.5 * dt,
      pitch: s.pitch + lean * 0.8 * dt,
      zoom: Math.min(nearest, Math.max(mapZoom(), s.zoom * Math.exp(closer * 1.3 * dt))),
    })
    busy = true
  }
  if (busy) remap(!flight && !pinch && !activeKeys.size)
}
function overview(full = false) {
  flight = mapped = null
  s.steady = false
  s.showcase = false
  reset()
  s.walk = true
  s.aerial = true
  s.inside = null
  s.cut = false
  walkingTo = null
  s.fullMap = full
  s.zoom = full ? mapZoom() : 1
  s.pitch = full ? 1.04 : 0.77
  s.yaw = full ? (lying() ? -Math.PI / 2 : 0) : 0.24
  s.pos = inView(full ? { x: 0, z: choosing && lying() ? 37 : 56 } : { x: 0, z: 10 })
  spotted = null
  render()
}
function showcase(i) {
  leaveMap(i)
  reset()
  near = i
  s.walk = true
  s.aerial = false
  s.inside = null
  s.showcase = true
  s.level = 0
  s.cut = false
  s.pos = { x: plots[i].x, z: plots[i].z }
  s.pitch = 0.34
  s.yaw = 0.38
  s.zoom = 1
  walkingTo = null
  render()
}
function visit(i) {
  leaveMap(i)
  s.showcase = false
  s.level = 0
  s.aerial = false
  near = i
  s.walk = true
  s.inside = null
  s.pos = { x: plots[i].x - 0.3, z: plots[i].z + (i === 12 ? 6.3 : 8.15) }
  s.yaw = -0.035
  s.pitch = 0.117
  s.zoom = 1
  walkingTo = null
  render()
}
// Out of the house by its front door, looking at the street.
function leave(i) {
  const house = s.houses[i],
    door = house.plans
      ? (frontDoor(house.plans[0]) ??
        layout(house.plans[0]).segments.find((w) => w.type === 'door' && w.normal))
      : { x: 0, z: (house.depth ?? 4.5) / 2, normal: 1 }
  if (!door) return visit(i)
  const { x, z, v, normal } = door
  s.inside = null
  s.level = 0
  near = i
  s.pos = { x: plots[i].x + x + (v ? normal * 0.7 : 0), z: plots[i].z + z + (v ? 0 : normal * 0.7) }
  s.yaw = v ? (normal > 0 ? -Math.PI / 2 : Math.PI / 2) : normal > 0 ? Math.PI : 0
  s.pitch = 0
  s.zoom = 1
  walkingTo = null
  render()
}
// Over the doorstep on foot: the place and the way one looks stay the same.
function cross(i, x, z) {
  s.inside = s.inside === null ? i : null
  s.level = 0
  near = i
  s.pos = { x, z }
  render()
}
function goToFloor(i, level) {
  const { plans } = s.houses[i]
  // At the end of the stair that leads there.
  const stair = level && planAt(plans, level === cellar ? cellar : under(level)).stair
  const dest = landing(planAt(plans, level), stair, level === cellar ? -0.5 : 5.5)
  if (!dest) return toast('벽을 닫아 바닥을 먼저 만들어요')
  s.inside = i
  s.level = level
  s.pos = { x: plots[i].x + dest.x, z: plots[i].z + dest.z }
  s.yaw = dest.yaw
  s.pitch = -0.16
  s.zoom = 0.85
  walkingTo = null
  render()
}
function enter() {
  if (s.aerial) return visit(teacher ? near : s.mine)
  if (s.inside !== null) return leave(s.inside)
  if (!canVisit(near))
    return toast(
      s.houses[near]
        ? '문을 닫아 둔 집이에요'
        : s.gifts[near]
          ? '아직 짓고 있어요. 완성되면 상자가 열려요'
          : '아직 주인이 없는 빈 터예요',
    )
  s.showcase = false
  if (s.houses[near].plans) return goToFloor(near, 0)
  s.pos = { x: plots[near].x, z: plots[near].z + (s.houses[near].depth ?? 4.5) / 2 - 0.4 }
  s.inside = near
  s.yaw = 0
  s.pitch = -0.21
  s.zoom = 0.85
  walkingTo = null
  render()
}
// In a class the village stays closed to children until the teacher opens it.
const homebound = () => !!code && !teacher && !choosing && !!lesson && lesson.stage !== 3
const outdoors = ['walk', 'map', 'fit', 'overview', 'visit', 'square', 'plot', 'enter', 'street'].concat(
  ['findBox', 'nextHouse'],
)
const canVisit = (i) =>
  !!s.houses[i] && !isLot(s.houses[i]) && (!!teacher || i === s.mine || s.houses[i].open)
// Blocks take a covering metre by metre, so the ready-made walls are left out but for the Korean posts.
const suits = (a) => a.type !== 'wall' || !isRaw() || [3, 8].includes(nth(a))
function catalogue() {
  if (variant && selection) {
    return items.filter((a) => a.type === selection.item.type && a.kind === selection.item.kind)
  }
  const plain = (text) => text.replaceAll(' ', '').toLowerCase()
  if (query)
    return items.filter(
      (a) => suits(a) && plain((a.shelf ?? styles[a.style]) + a.name).includes(plain(query)),
    )
  if (!tab) return items.filter((a) => saved.includes(a.id))
  const all = items
    .filter(
      (a) =>
        suits(a) &&
        sections[tab][shelf[tab] ?? 0][1](a) &&
        (style < 0 || a.room < 0 || a.style === style),
    )
    // The Korean wall, door and window come first, not behind all the plain ones.
    .sort((a, b) => [18, 19].indexOf(b.group) - [18, 19].indexOf(a.group))
  if (style >= 0) return all
  // One of each kind. Its other shapes are found once it stands there. Trees differ by name.
  const names = new Set()
  return all.filter((a) => {
    if (a.shelf || a.room < 0 || (a.type === 'garden' && !a.kind)) return true
    if (a.style !== (a.kind * 3) % 8 || names.has(a.name)) return false
    return names.add(a.name)
  })
}
// Looks at the house from higher up or from lower down.
function lean(from, by) {
  if (s.gaze) s.gaze.pitch = Math.min(1.32, Math.max(-1.24, from + by))
  else if (s.cut || s.design) {
    const usual = s.design ? 0.42 : 0.64
    s.tilt = Math.min(1.24 - usual, Math.max(0.06 - usual, from - by))
  } else s.pitch = Math.min(1.32, Math.max(0.2, from + by))
}
const leaning = () => (s.gaze ? s.gaze.pitch : s.cut || s.design ? s.tilt : s.pitch)
function enterDesign() {
  if (s.design) return
  s.tilt = 0
  s.gaze = null
  s.design = true
  // Seen almost from above and square on, like drawing on paper.
  s.yaw = 0.06
  s.cut = true
  s.grid = true
  s.zoom = 1
}
function leaveDesign() {
  if (!s.design) return
  s.design = s.grid = false
  s.yaw = 0.475
  s.tilt = 0
  builder.clear()
  builder.use('pick')
  builder.paint()
}
// Windows and doors: the one picked, or else the next one to be hung.
const hung = { 창문: 'windows', 문: 'doors' }
// They are hung on the walls as seen from outside. On the plan it can be done too.
const hanging = () =>
  (!front &&
    !(s.design || s.walk || s.cut || s.aerial || s.showcase || query || variant || tool) &&
    !!own() &&
    !isLot(own()) &&
    hung[here()]) ||
  null
const holes = () => (s.design && !query && hung[here()]) || hanging()
const commonLook = (kind, h = own()) =>
  kind === 'windows'
    ? { i: h.window, c: h.tint.window, bars: h.tint.bars, shutters: h.tint.shutters, bare: h.bare }
    : { i: h.door, c: h.tint.door }
const sameLook = (a, b) =>
  ['i', 'c', 'bars', 'shutters', 'bare'].every((k) => (a[k] ?? null) === (b[k] ?? null))
function lookFor(kind) {
  const look = brush[kind]
  return look && !sameLook(look, commonLook(kind)) ? look : undefined
}
// A shape just taken from its card goes on the next thing pressed, also on one that hangs already.
let taken = null
function stamp(kind) {
  const fresh = taken === kind
  taken = null
  return fresh
}
const pickedHole = () => {
  const kind = holes()
  return kind && builder.picked?.kind === kind ? builder.picked : null
}
function lookNow() {
  const kind = holes(),
    picked = pickedHole()
  if (!picked) return brush[kind] ?? commonLook(kind)
  return commonLook(kind, lookOf({ ...own(), plans: builder.plans }, builder.level, picked.id))
}
function setLook(patch) {
  const kind = holes(),
    look = Object.fromEntries(
      Object.entries({ ...lookNow(), ...patch }).filter(([, v]) => v !== undefined && v !== null),
    )
  brush[kind] = look
  if (pickedHole()) builder.restyle(lookFor(kind))
  // Without one in hand, a colour or the bars change on all of them. A shape is for the next one.
  else if (!('i' in patch)) return changeAll(patch)
  else taken = kind
  render()
}
function changeAll(patch) {
  const kind = holes(),
    h = asPlan(own()),
    held = brush[kind]
  if (kind === 'windows') {
    const { c, ...rest } = patch
    if ('bare' in patch) h.bare = patch.bare
    if ('c' in patch) h.tint.window = c
    for (const key of ['bars', 'shutters']) if (key in rest) h.tint[key] = rest[key]
  } else h.tint.door = patch.c
  for (const p of h.plans)
    for (const id of p[kind]) if (p.looks?.[id]) p.looks[id] = { ...p.looks[id], ...patch }
  change(h)
  brush[kind] = held
  render()
}
// All windows, or all doors, become like the one in hand.
function matchLooks() {
  const kind = holes(),
    { i, c, bars, shutters, bare } = lookNow(),
    h = asPlan(own())
  if (kind === 'windows') {
    Object.assign(h, { window: i, bare })
    Object.assign(h.tint, { window: c, bars, shutters })
  } else {
    h.door = i
    h.tint.door = c
  }
  for (const p of h.plans)
    if (p.looks)
      p.looks = Object.fromEntries(
        Object.entries(p.looks).filter(
          ([id, l]) => !p[kind].includes(Number(id)) || widthOf(kind, l.i) > 1,
        ),
      )
  delete brush[kind]
  change(h)
}
// Which shape of its type a card stands for.
const nth = (item) => (item.shelf ? item.n : item.style)
function lotDock() {
  return s.design
    ? '<section id="dock" class="lot"><div><h2>바닥을 끌어서 방을 그려요</h2><p>크기는 나중에 바꿀 수 있어요</p></div>' +
        '</section>'
    : '<section id="dock" class="lot"><div><h2>여기가 내 땅이에요</h2><p>바닥에 방을 그리면 벽이 세워져요</p></div>' +
        button('design', HousePlus, '방 그려서 짓기', '방 그려서 짓기', 'primary') +
        '</section>'
}
// Floors and wallpaper go on the whole house or on one room at a time. The last way chosen stays.
// Outer walls are covered all at once, by the floor, or metre by metre.
let piecewise = false
let roomwise = false,
  lastRoom = null
// A house begun as bare blocks is finished by hand, wall by wall and room by room.
const isRaw = () => !!own().raw && !!own().plans
const manyRooms = () => !!own().plans && roomsOf(planAt(own().plans, s.level)).length > 1
const lining = ['paper', 'floor', 'ceiling']
// A house whose rooms already differ goes on room by room.
const byRoom = (type) =>
  lining.includes(type) &&
  (isRaw() || (manyRooms() && (roomwise || !!own().rooms?.some((r) => r.type === type))))
// The room last pressed on this floor, or else the biggest.
function roomNow() {
  const rooms = roomsOf(planAt(own().plans, s.level))
  if (!rooms.some((r) => r.has(lastRoom))) [lastRoom] = rooms[0] ?? [null]
  return lastRoom
}
// Whether a part of the house, such as a roof, is the one it has now.
function installed(item) {
  if (item.room >= 0) return false
  // While walls are covered by hand, the card in hand is the one that counts.
  if (item.type === 'facade' && selection?.area === 'each')
    return !selection.wipe && selection.item.id === item.id
  if (item.type === 'wall' && selection?.area === 'each') return false
  const h = own(),
    n = nth(item)
  if (item.type === 'window' || item.type === 'door')
    return holes() ? lookNow().i === n : h[item.type] === n
  if (item.type === 'roof' && h.roofless) return false
  if (item.type === 'wall' && (h.facade >= 0 || (h.raw && !n))) return false
  if (byRoom(item.type)) return finishAt(h, s.level, item.type)(roomNow()).i === n
  return h[item.type] === n || (item.type === 'facade' && h.upperFacade === n)
}
// The shelf where another shape for a part of the house is found.
const homeOf = {
  roof: '지붕',
  deck: '지붕',
  wall: '외벽',
  windows: '창문',
  doors: '문',
  stair: '계단',
  porch: '현관 지붕',
  awning: '창문 차양',
  ledge: '창가 화단',
  lantern: '벽등',
  rail: '옥상 난간',
  planter: '옥상 난간',
}
const partNames = {
  roof: '지붕',
  wall: '벽',
  windows: '창문',
  doors: '문',
  porch: '현관 지붕',
  awning: '창문 차양',
  ledge: '창가 화단',
  lantern: '벽등',
  rail: '옥상 난간',
  planter: '난간 화분',
  deck: '옥상 정자',
  stair: '계단',
}
function nameOf({ kind }) {
  const item = items.find((a) => a.type === kind && a.shelf && a.i === own()[kind])
  return item?.name ?? partNames[kind]
}
function touch(pick) {
  const [kind, level, id] = pick.split(':')
  reset()
  fixture = {
    pick,
    kind,
    level: Number(level),
    id: id === undefined ? null : Number(id),
    at: game.hitAt,
  }
  render()
}
function strip(kind) {
  const h = structuredClone(own())
  delete h[kind]
  delete h.tint[kind]
  if (h.rooms) h.rooms = h.rooms.filter((r) => r.type !== kind)
  if (kind === 'facade') {
    delete h.upperFacade
    delete h.tint.upperFacade
  }
  // Older houses have flower boxes and lamps of their own.
  if (kind === 'ledge' || kind === 'lantern') h[kind] = -1
  if (h.off) h.off = h.off.filter((at) => !at.startsWith(kind + ':'))
  change(h)
}
// Ready-made houses have no plan of their own until a part of them is changed.
function asPlan(house) {
  const h = structuredClone(house)
  if (h.plans) return h
  return { ...h, plans: convert(h), walls: [] }
}
// Takes away what was tapped: one window and its trim, or the same trim on every window.
function dropFixture(all) {
  const { kind, level, at } = fixture
  let { id } = fixture
  if (kind === 'wall') return toast('벽은 집 안에서 지울 수 있어요')
  if (kind === 'roof') return change({ ...asPlan(own()), roofless: true })
  if (kind === 'rail') return change({ ...own(), rail: 2 })
  if (kind === 'deck') return change({ ...own(), plain: true })
  if (kind === 'planter') return change({ ...own(), rail: 1 })
  if (['porch', 'lantern'].includes(kind) || all || (id === null && ['ledge', 'awning'].includes(kind)))
    return strip(kind)
  if (kind === 'ledge' || kind === 'awning')
    return change({ ...own(), off: [...(own().off ?? []), kind + ':' + level + ':' + id] })
  const h = asPlan(own())
  if (kind === 'stair') delete h.plans[level || 0].stair
  else {
    const floor = h.plans[level || 0]
    id ??= holeNear(floor, kind, at)
    h.plans[level || 0] = mates(floor, id).reduce((p, at) => opening(p, at, null), floor)
  }
  change(h)
  if (kind === 'doors') missDoor()
}
// A house from before walls could be drawn has its windows and doors found by where it was tapped.
function holeNear(floor, kind, at) {
  const far = (hole) => {
    const c = coords(hole)
    return Math.hypot((c.x + (c.v ? 0 : 1)) / 2 - 5 - at.x, (c.z + (c.v ? 1 : 0)) / 2 - 4 - at.z)
  }
  return [...floor[kind]].sort((a, b) => far(a) - far(b))[0]
}
const doorless = (h) => !!h.plans && !isLot(h) && !hasEntrance(h.plans[0])
// While building a house may do without a door. It cannot be shown to the others like that.
function missDoor() {
  if (doorless(own()))
    toast(
      s.gifts[s.mine]
        ? '바깥문이 없어요. 공개하기 전에 하나 달아 주세요'
        : '바깥문이 없어요. 친구들이 들어올 문을 달아 주세요',
    )
}
function fixtureBar() {
  const { kind, id } = fixture
  const each = id !== null && ['ledge', 'awning'].includes(kind)
  return (
    '<div class="actionBar float"><b class="what">' +
    nameOf(fixture) +
    '</b>' +
    (each ? button('drop:all', Trash2, '모두 지우기') : '') +
    (kind === 'wall' ? '' : button('drop', Trash2, each ? '이것만 지우기' : '지우기')) +
    (kind === 'wall' && s.cut
      ? button('shelf:벽지', PaintRoller, '벽지 바꾸기') + button('design', Move, '벽 옮기기')
      : button('reshape', Palette, '바꾸기', '모양과 색 바꾸기', 'primary')) +
    button('cancel', X, '', '닫기') +
    '</div>'
  )
}
const plainCard = (action, icon, label, on = false) =>
  '<button class="card plainCard' +
  (on ? ' worn' : '') +
  '" data-do="' +
  action +
  '"><span class="art">' +
  svg(icon) +
  '</span><strong>' +
  label +
  '</strong></button>'
const hasFloor = (level) => layout(planAt(builder.plans, level)).cells.size > 0
const upperFloor = () => hasFloor(1)
const floorName = (level) => ['1층', '2층', '3층', '지하'][level]
const addFloor = (level, how = '') =>
  [
    'floor:' + level,
    level === cellar ? Shovel : Copy,
    ['', '2층 올리기', '3층 올리기', '지하실 파기'][level],
  ].concat(how)
// The first cards of a shelf: the tools for building by hand, or having none of something.
function specials() {
  if (variant || query || !tab) return []
  const h = own(),
    // Ready-made houses come with their beams.
    framed = h.framed || !h.plans
  const none = (key, label) => {
    const builtIn = !h.plans && h[key] == null && (key === 'ledge' || key === 'lantern')
    const now = byRoom(key) ? finishAt(h, s.level, key)(roomNow()).i : h[key]
    return [plainCard('bare:' + key, Ban, label, !(now >= 0) && !builtIn)]
  }
  const use = (id, icon, label) => plainCard('use:' + id, icon, label, s.design && builder.tool === id)
  return (
    {
      방: () => [
        use('room', Square, '방 그리기'),
        use('pick', Move, '벽 밀어 넓히기'),
        use('wall', BrickWall, '벽 세우기'),
        ...[over(s.level), s.level ? null : cellar]
          .filter((level) => level && hasFloor(s.level) && !hasFloor(level))
          .map((level) => plainCard(...addFloor(level))),
      ],
      계단: () => [
        use('stair', ArrowUpRight, '계단 놓기'),
        plainCard('spin', RotateCw, '방향 돌리기'),
        ...(builder.plans[s.level]?.stair ? [plainCard('dropStair', Trash2, '계단 지우기')] : []),
      ],
      지붕: () => [
        plainCard('roofless', Ban, '지붕 없음', !!h.roofless),
        ...(h.plans && h.roof === 1 && !h.roofless
          ? [
              plainCard(
                'plain:' + (h.plain ? 0 : 1),
                h.plain ? House : Ban,
                h.plain ? '옥상 정자 놓기' : '정자 없애기',
              ),
            ]
          : []),
      ],
      외벽: () => [
        plainCard(
          'frame:' + (framed ? 0 : 1),
          framed ? Ban : Square,
          framed ? '테두리 없애기' : '테두리 넣기',
        ),
        ...(isRaw() && h.wall ? [plainCard('posts', Trash2, '기둥 없애기')] : []),
      ],
      벽지: () => none('paper', isRaw() ? '맨 벽' : '벽지 없음'),
      바닥: () => none('floor', isRaw() ? '맨바닥' : '기본 마루'),
      천장: () => none('ceiling', isRaw() ? '맨 천장' : own().roofless ? '천장 없음' : '흰 천장'),
      '현관 지붕': () => none('porch', '없음'),
      '창문 차양': () => none('awning', '없음'),
      '창가 화단': () => none('ledge', '없음'),
      벽등: () => none('lantern', '없음'),
      '옥상 난간': () => [
        ...(h.wall === 1 ? [plainCard('rail:0', Flower2, '난간과 화분', !h.rail)] : []),
        plainCard(
          'rail:' + (h.wall === 1 ? 1 : 0),
          Fence,
          '난간',
          h.wall === 1 ? h.rail === 1 : h.rail !== 2,
        ),
        plainCard('rail:2', Ban, '없음', h.rail === 2),
      ],
    }[here()]?.() ?? []
  )
}
function itemCard(item) {
  const { index } = lookup[item.id]
  return (
    '<button data-do="item:' +
    item.id +
    '" class="card ' +
    (selection?.item.id === item.id ? 'active' : '') +
    (installed(item) ? ' worn' : '') +
    '" title="' +
    (item.shelf ?? styles[item.style]) +
    ' · ' +
    item.name +
    '"><i class="fav' +
    (saved.includes(item.id) ? ' on' : '') +
    '" data-do="heart:' +
    item.id +
    '">' +
    svg(Heart) +
    '</i>' +
    '<span class="art" style="background-image:url(' +
    strips['./shelf/' + Math.floor(index / 16) + '.webp'] +
    ');background-position:' +
    ((index % 16) / 15) * 100 +
    '%"></span><strong>' +
    (variant && item.room >= 0 ? styles[item.style] : item.name) +
    '</strong></button>'
  )
}
function dock() {
  if (isLot(own())) return lotDock()
  if (folded)
    return (
      '<section id="dock" class="folded">' +
      button('fold', PanelRightOpen, '메뉴', '메뉴 열기') +
      '</section>'
    )
  const title = variant ? selection.item.name + ' 다른 모양' : query ? '“' + safe(query) + '” 찾기' : ''
  const nav =
    [1, 5, 2, 3, 4, 0]
      .map((i) => button('tab:' + i, icons[i], tabs[i], tabs[i], !query && tab === i ? 'on' : ''))
      .join('') + button('search', Search, '찾기', '물건 찾기', query ? 'on' : '')
  const list = title
    ? ''
    : (sections[tab] ?? [])
        .map(([name], i) =>
          name === '옥상 난간' && !upperFloor()
            ? ''
            : button('shelf:' + name, null, name, name, (shelf[tab] ?? 0) === i ? 'on' : ''),
        )
        .join('') +
      ([2, 3, 4].includes(tab)
        ? button('filter', Palette, style >= 0 ? styles[style] : '스타일', '스타일 고르기', 'pick')
        : '')
  // The storey above has to be there before anything can be put on it.
  const missing = s.design && s.level && !hasFloor(s.level)
  const cards = missing ? '' : specials().join('') + catalogue().map(itemCard).join('')
  return (
    '<section id="dock" class="panel' +
    (list ? '' : ' wide') +
    '"><nav class="tabs">' +
    nav +
    '</nav>' +
    button('fold', PanelRightClose, '', '메뉴 접기', 'fold') +
    (title ? '<header>' + button('back', ChevronLeft, '목록') + '<b>' + title + '</b></header>' : '') +
    (list ? '<div class="shelves">' + list + '</div>' : '') +
    '<div class="cards" data-key="' +
    [tab, shelf[tab] ?? 0, variant, query, style].join() +
    '">' +
    (missing
      ? '<div class="none"><p>' +
        ['', '아직 2층이 없어요', '아직 3층이 없어요', '아직 지하실이 없어요'][s.level] +
        '</p>' +
        button(...addFloor(s.level, ['아래층과 같은 모양으로 만들기', 'primary'])) +
        '</div>'
      : cards ||
        '<div class="none">' +
          (!tab && !query ? '물건에 있는 하트를 누르면 여기에 모여요' : '그런 물건이 없어요') +
          '</div>') +
    '</div>' +
    (missing ? '' : paints()) +
    '</section>'
  )
}
const swatches = (now) =>
  '<div class="swatches">' +
  colors
    .map(
      (color, j) =>
        '<button class="swatch ' +
        (color === now ? 'active' : '') +
        '" style="background:' +
        color +
        '" data-do="color:' +
        j +
        '" aria-label="색상 ' +
        (j + 1) +
        '"></button>',
    )
    .join('') +
  '</div>'
// The parts of a window that take a colour of their own.
function tintParts(look) {
  if (holes() !== 'windows') return []
  const parts = [['c', '창틀']]
  if (!look.bare && look.i < 9) parts.push(['bars', '창살'])
  if ([0, 5, 6].includes(look.i)) parts.push(['shutters', '덧창'])
  return parts
}
const tintNow = (look) => (tintParts(look).some(([key]) => key === tinted) ? tinted : 'c')
// What the open shelf has on the house now, so that its colours are at hand before any press.
const current = () =>
  !variant && !query && sections[tab]?.[shelf[tab] ?? 0]
    ? items.find((a) => a.room < 0 && sections[tab][shelf[tab] ?? 0][1](a) && installed(a))
    : undefined
// Colours and such for what is in hand. They stand under the cards.
function paints() {
  const toggles = (list) =>
    list.map(([act, label, on]) => button(act, null, label, label, on ? 'on' : '')).join('')
  const box = (title, options, c) =>
    '<div class="paints">' +
    (title || options
      ? '<div class="options">' + (title ? '<b>' + title + '</b>' : '') + options + '</div>'
      : '') +
    swatches(c) +
    '</div>'
  const kind = holes()
  if (kind) {
    const look = lookNow(),
      parts = tintParts(look),
      part = tintNow(look)
    return box(
      (pickedHole()
        ? { doors: '이 문', windows: '이 창문' }
        : { doors: '모든 문', windows: '모든 창문' })[kind],
      (parts.length > 1
        ? toggles(parts.map(([key, label]) => ['tint:' + key, label, key === part]))
        : '') +
        (kind === 'windows' && look.i < 9
          ? button('panes', Grid2X2, look.bare ? '창살 넣기' : '창살 빼기')
          : '') +
        (widthOf(kind, look.i) === 1
          ? button('match', Copy, '모두 똑같이', '모두 이 모양으로 바꾸기')
          : ''),
      look[part],
    )
  }
  const item = selection?.item ?? current()
  if (!item) return ''
  const twoFloors = own().plans && upperFloor()
  const c = selection ? selection.c : own().tint[item.type]
  if (item.room >= 0)
    return box(
      item.name,
      item.shelf || variant ? '' : button('variants', Blocks, '다른 모양', '디자인 8종 보기'),
      c,
    )
  return box(
    '',
    item.type === 'facade'
      ? toggles([
          ...(isRaw() ? [] : [['clad:all', '집 전체', selection?.area === undefined]]),
          ...(twoFloors && !isRaw()
            ? [
                ['clad:0', '1층만', selection?.area === 0],
                ['clad:1', hasFloor(2) ? '위층만' : '2층만', selection?.area === 1],
              ]
            : []),
          ['clad:each', '한 칸씩', selection?.area === 'each' && !selection.wipe],
          ...(selection?.area === 'each' ? [['clad:none', '칠 지우기', !!selection.wipe]] : []),
        ])
      : lining.includes(item.type) && manyRooms() && !isRaw()
        ? toggles([
            ['span:all', '집 전체', selection ? selection.room == null : !byRoom(item.type)],
            [
              'span:room',
              s.gaze ? '이 방만' : '방 하나만',
              selection ? selection.room != null : byRoom(item.type),
            ],
          ])
        : '',
    c,
  )
}
const erasing = () => tool === 'erase' || (s.design && builder.tool === 'erase')
const hintBar = (text, extra = '') =>
  '<div class="actionBar float hint"><b class="what">' + text + '</b>' + extra + '</div>'
// What can be done to the chosen thing, right under the house.
function actions() {
  if (guide !== null && s.design) return ''
  if (erasing()) return hintBar(hints.erase, button('erase', Check, '그만', '그만 지우기', 'primary'))
  if (s.design || (hanging() && !fixture)) {
    if (s.design && (isLot(own()) || (s.level && !hasFloor(s.level)))) return ''
    const { picked } = builder
    if (!picked) return hintBar(hints[hanging() ? hanging() + 'Out' : builder.tool])
    return (
      '<div class="actionBar float"><b class="what">' +
      partNames[picked.kind] +
      '</b>' +
      (picked.kind === 'stair' ? button('spin', RotateCw, '돌리기', '계단 방향 바꾸기') : '') +
      (builder.removable ? button('dropPicked', Trash2, '지우기') : '<span>끌면 방이 커져요</span>') +
      button('unpick', Check, '됐어요', '됐어요', 'primary') +
      '</div>'
    )
  }
  if (fixture) return fixtureBar()
  if (selection?.item.room >= 0)
    return (
      '<div class="actionBar float">' +
      button('turn', RotateCw, '돌리기') +
      button('again', CopyPlus, '하나 더') +
      button('scrap', Trash2, '지우기') +
      button('cancel', Check, '됐어요', '됐어요', 'primary') +
      '</div>'
    )
  if (s.gaze)
    return hintBar(
      '천장을 올려다보는 중',
      manyRooms() ? button('nextRoom', DoorOpen, '다음 방', '다음 방 천장 보기') : '',
    )
  if ((roomwise || (isRaw() && manyRooms())) && selection?.room != null && !s.gaze)
    return hintBar('바꾸고 싶은 방을 누르세요')
  if (selection?.area === 'each')
    return hintBar(
      selection.wipe ? '되돌릴 벽을 누르거나 쭉 끌어요' : '바꿀 벽을 누르거나 쭉 끌어요',
      button('cancel', Check, '그만', '그만 칠하기', 'primary'),
    )
  return ''
}
function stack(...buttons) {
  return '<div class="float stack">' + buttons.join('') + '</div>'
}
function markup() {
  if (front) return lobby.front(account)
  const time = remaining(lesson, skew)
  const busy = (code || choosing) && lesson && (lesson.n || time !== null)
  const brand =
    '<button id="brand" class="float" title="처음 화면으로" aria-label="처음 화면으로" data-do="home"><img alt="" src="/house.png"><h1>우리 반 마을</h1><span class="group' +
    (busy ? ' busy' : '') +
    '">' +
    (busy && (!teacher || innerWidth < 1000)
      ? ''
      : '<i class="dot"></i>' +
        (code || choosing ? safe(code || choosing.roomCode) : demo ? '샘플 마을' : '혼자 짓기')) +
    (busy
      ? (lesson.n ? '<b>' + lessonName(lesson.n) + '</b>' : '') +
        (lesson.goal && !teacher ? '<em>' + safe(lesson.goal) + '</em>' : '') +
        (time === null ? '' : '<time data-clock>' + clockText(time) + '</time>')
      : '') +
    '</span></button>'
  if (choosing)
    return (
      brand +
      lobby.pins(names, choosing.spot) +
      lobby.claimBar(choosing.spot, plots.filter((_, i) => !names[i]).length)
    )
  const mode =
    '<div class="float modes">' +
    (teacher
      ? button('members', School, '우리 반') +
        button('mail', Mail, '편지함' + (letters.length ? ' ' + letters.length : ''), '우리 반 편지')
      : button('build', Hammer, '집 짓기', '집 짓기', s.walk ? '' : 'on') +
        (homebound()
          ? button('walk', Lock, '마을 산책', '마을 산책은 선생님이 열어요', 'shut')
          : button('walk', Footprints, '마을 산책', '마을 산책', s.walk ? 'on' : ''))) +
    '</div>'
  const utils =
    '<div class="utilities">' +
    (teacher
      ? ''
      : button(
          'save',
          CloudCheck,
          '<span id="status">' + saveStatus + '</span>',
          '저장 정보',
          'float save',
        )) +
    (code && !teacher && s.gifts[s.mine] && !isLot(own())
      ? button('unwrap', Send, '제출', '다 지은 집 제출하기', 'float reveal')
      : code && !teacher && homebound() && !isLot(own())
        ? button('submitted', Check, '제출함', '제출했어요', 'float handed')
        : '') +
    (code && !teacher && !(s.gifts[s.mine] && !isLot(own()))
      ? button('praised', Heart, String(praisesOf(s.mine).size), '받은 칭찬', 'float hearts')
      : '') +
    (code && !teacher && (lesson?.quota || letters.length)
      ? button('mail', Mail, unread() ? '<i>' + unread() + '</i>' : '', '내 우체통', 'float mail')
      : '') +
    (s.walk || teacher
      ? button('sound', sound ? Volume2 : VolumeX, '', sound ? '소리 끄기' : '소리 켜기', 'float')
      : '') +
    button('settings', Settings, '', '설정과 도움말', 'float') +
    '</div>'
  const right =
    '<div class="tools right">' +
    stack(button('in', Plus, '', '확대'), button('out', Minus, '', '축소')) +
    stack(button('ccw', RotateCcw, '', '왼쪽으로 회전'), button('cw', RotateCw, '', '오른쪽으로 회전')) +
    (s.walk || s.gaze
      ? ''
      : '<div class="float stack lean">' +
        (button('higher', ChevronUp, '', '더 위에서 보기') +
          button('lower', ChevronDown, '', '더 낮게 보기')) +
        '</div>') +
    (s.walk ? button('center', Scan, '', '시점 초기화', 'float circle') : '') +
    '</div>'
  const floorHouse = s.walk ? s.houses[s.inside] : own()
  const lot = !s.walk && isLot(own())
  const plans = s.walk ? floorHouse?.plans : lot ? null : builder.plans
  const has = (i) => layout(planAt(plans, i)).cells.size > 0
  const label =
    lot || !plans || (s.walk && !floorHouse?.plans?.slice(1).some((p) => p.edges.length))
      ? ''
      : '<div class="levels float">' +
        (s.walk ? '' : button('outside', House, '집 밖', '집 밖 보기', !s.cut && !s.gaze ? 'on' : '')) +
        // Each floor there is, and while building the next ones that can be added.
        [cellar, 0, 1, 2]
          .filter((i) => has(i) || (!s.walk && (i !== 2 || has(1))))
          .map((i) =>
            button(
              'level:' + i,
              has(i) ? null : Plus,
              floorName(i),
              floorName(i) + ' 보기',
              (s.walk || s.cut || s.gaze) && s.level === i ? 'on' : '',
            ),
          )
          .join('') +
        '</div>'
  const left =
    '<div class="tools left">' +
    stack(
      button('undo', Undo2, '취소', '실행 취소', '', !history.length),
      button('redo', Redo2, '다시', '다시 실행', '', !future.length),
      lot ? '' : button('erase', Eraser, '지우기', '지우기', erasing() ? 'on' : ''),
    ) +
    '</div>'
  const toMap = teacher
    ? button('toMap', MapIcon, '지도로', '보던 지도로 돌아가기')
    : button('map', MapIcon, '마을 지도')
  const walkbar = s.aerial
    ? '<div class="walkbar float">' +
      button('map', MapIcon, '마을 지도') +
      button('fit', Scan, '전체 보기') +
      (teacher && spotted !== null && names[spotted]
        ? button(
            'plot:' + spotted,
            Footprints,
            '# 집 앞으로'.replace('#', () => safe(names[spotted])),
            '집 앞으로',
            'primary',
          ) +
          praiseButton() +
          letterButton()
        : '') +
      (teacher ? '' : button('visit', House, '내 집으로', '내 집으로', 'primary')) +
      '</div><div class="mapKeys float"><b>끌기</b>이동<b>오른쪽 끌기</b>돌리기<b>휠</b>확대<b>Q E</b>회전</div>'
    : s.showcase
      ? '<div class="walkbar float">' +
        (homebound()
          ? button('build', Hammer, '집으로 돌아가기', '집으로 돌아가기', 'primary')
          : toMap +
            button('street', Footprints, '집 앞으로') +
            button('enter', DoorOpen, '집 안으로', '집 방문', 'primary', !canVisit(near))) +
        praiseButton() +
        '</div>'
      : '<div class="walkbar float">' +
        toMap +
        button(
          'enter',
          DoorOpen,
          s.inside !== null
            ? '밖으로'
            : canVisit(near)
              ? '집에 들어가기'
              : s.houses[near] && !isLot(s.houses[near])
                ? '닫힌 집'
                : s.gifts[near]
                  ? '짓는 중'
                  : '빈 터',
          '집 방문',
          'primary',
          !canVisit(near),
        ) +
        (s.inside === null
          ? button('showcase', Camera, '멀리서 보기')
          : teacher
            ? ''
            : button('visit', House, '내 집')) +
        praiseButton() +
        letterButton() +
        holdButton() +
        '</div>' +
        '<div class="keys float"><i></i><b>WASD</b>걷기<b>E</b>' +
        (s.inside !== null ? '밖으로' : '집에 들어가기') +
        (letterButton() ? '<b>F</b>편지' : '') +
        (praiseButton() ? '<b>R</b>칭찬' : '') +
        (holdButton()
          ? '<b>G</b>' +
            (lesson.hold ? '학생 화면 돌려주기' : lesson.stage === 3 ? '함께 보기' : '학생 화면 멈추기')
          : '') +
        '<b>M</b>지도<b>Esc</b>마우스 꺼내기</div>' +
        '<div class="pad">' +
        [ArrowUp, ArrowLeft, ArrowDown, ArrowRight]
          .map((icon, i) =>
            button('step:' + i, icon, '', ['앞으로', '왼쪽', '뒤로', '오른쪽'][i], 'float'),
          )
          .join('') +
        '</div>'
  return (
    brand +
    mode +
    utils +
    (s.aerial || s.showcase ? '' : guide === null ? label : coach()) +
    right +
    (s.walk
      ? walkbar
      : left +
        '<div id="bench">' +
        actions() +
        (isLot(own()) && guide === null ? dock() : '') +
        '</div>' +
        (isLot(own()) || guide === 0 || guide === 1 ? '' : dock()))
  )
}
// Out in the village the console is away, so the grip on the screens goes along.
function holdButton() {
  if (!teacher || lesson?.stage < 2) return ''
  const way = lesson.stage === 3 ? 'follow' : 'lock',
    on = !!lesson.hold
  return button(
    'hold:' + (on ? 'free' : way),
    way === 'follow' ? Users : Lock,
    way === 'follow' ? '함께 보기' : '학생 화면 멈추기',
    on ? '학생 화면 돌려주기' : way === 'follow' ? '학생들과 함께 보기' : '학생 화면 멈추기',
    on ? 'on' : '',
  )
}
function letterButton() {
  const i = s.inside ?? near
  return canWrite(i) ? button('letter:' + i, Mail, '편지', '이 집 우체통에 글 남기기') : ''
}
function praiseButton() {
  const i = s.inside ?? near
  if (!code || !finished(i) || i === me()) return ''
  const n = praisesOf(i).size
  return button(
    'praise',
    Heart,
    '칭찬' + (n ? ' ' + n : ''),
    '이 집 칭찬하기',
    praisesOf(i).has(me()) ? 'given' : '',
  )
}
function render() {
  lookUp()
  // The cards stay where they were scrolled to as long as they are the same ones.
  const was = $('.cards'),
    at = was && [was.dataset.key, was.scrollTop, $('.shelves')?.scrollTop ?? 0]
  $('main').innerHTML = markup()
  s.panel = $('main').className = $('#dock.panel') ? 'desk' : $('#dock.folded') ? 'desk closed' : ''
  const cards = $('.cards')
  if (at && cards) {
    if (cards.dataset.key === at[0]) cards.scrollTop = at[1]
    if ($('.shelves')) $('.shelves').scrollTop = at[2]
  }
  $('.shelves .on')?.scrollIntoView({ block: 'nearest' })
  drawControl()
  drawBoard()
  update()
}
function modal(title, content, look = '') {
  if (look !== 'slides') keepDraft()
  dialog.className = look
  dialog.innerHTML =
    '<header class="row"><h2>' + title + '</h2>' + button('close', X, '', '닫기') + '</header>' + content
  if (!dialog.open) dialog.showModal()
  activeKeys.clear()
}
const walkHelp =
  '<p><b>마을 산책</b><br>마우스를 움직이면 고개가 돌아가고 방향키나 WASD로 걸어요. Esc를 누르면 마우스가 다시 나와요. 폰과 태블릿은 화면을 끌어 둘러봐요. 지도에서 친구 집을 고르면 현관 앞으로 이동해요.</p>'
const moodNames = { day: '낮', dusk: '노을', night: '밤' }
const effectNames = { auto: '자동', high: '화려하게', low: '가볍게' }
const pickOne = (label, name, options, current) =>
  '<div class="row">' +
  label +
  '<div class="segments">' +
  Object.entries(options)
    .map(([id, text]) => button(name + ':' + id, null, text, text, id === current ? 'on' : ''))
    .join('') +
  '</div></div>'
const looks = () =>
  pickOne('하늘', 'mood', moodNames, mood) + pickOne('화면 효과', 'effects', effectNames, effects)
function settings() {
  if (teacher)
    return modal(
      '마을 설정',
      looks() + walkHelp + button('home', House, '처음 화면으로', '처음 화면으로', 'soft wide'),
    )
  modal(
    '마을 설정',
    button('home', House, '처음 화면으로', '처음 화면으로', 'soft wide') +
      '<div class="row">친구에게 집 공개' +
      button(
        'open',
        DoorOpen,
        own().open ? '구경 오세요' : '비공개',
        '방문 허용',
        own().open ? 'on' : 'soft',
      ) +
      '</div>' +
      (code
        ? '<div class="row">' +
          (s.gifts[s.mine] ? '선물상자에 가려져 있어요' : '친구들이 볼 수 있어요') +
          (s.gifts[s.mine]
            ? button('unwrap', Send, '제출하기', '제출하기', 'on')
            : button('wrap', Gift, '다시 포장', '다시 포장하기', 'soft')) +
          '</div>'
        : '') +
      looks() +
      '<div class="row">소리' +
      button(
        'sound',
        sound ? Volume2 : VolumeX,
        sound ? '켜짐' : '꺼짐',
        '소리',
        sound ? 'on' : 'soft',
      ) +
      '</div>' +
      (isLot(own())
        ? ''
        : '<div class="row">비우기<span>' +
          button('empty', null, '가구와 정원만', '가구와 정원만 비우기', 'soft') +
          button('raze', null, '집 전부', '빈 땅에서 새로 짓기', 'soft') +
          '</span></div>') +
      '<p><b>집 짓기</b><br>카드를 누르면 바로 생겨요. 놓인 물건은 끌어서 옮기고, 눌러서 색을 바꾸거나 지워요. 마음에 안 들면 왼쪽 취소를 누르면 돼요.</p>' +
      walkHelp +
      button('save', CloudCheck, '저장 정보', '저장 정보', 'soft wide') +
      (host ? '<br><br>' + button('members', Users, '우리 반 관리', '우리 반 관리', 'soft wide') : ''),
  )
}
// For a child who is already in: a new password, or the first one of a house from before there were any.
function pinForm(first) {
  modal(
    first ? '비밀번호를 정해요' : '비밀번호 바꾸기',
    '<form id="pinForm"><p>다른 기기에서도 이름을 누르고 이 숫자만 넣으면 내 집이 열려요. 잊지 않을 숫자 4자리로 정해요.</p>' +
      lobby.pinSlots() +
      '<button class="go">이걸로 할래요</button></form>',
  )
  $('#pinForm input').focus()
}
// The first lesson. Each step waits for the child to do the thing itself.
const lessons = [
  ['방 그리기', '손 모양처럼 바닥을 쭉 끌어 보세요'],
  ['방 키우기', '벽을 잡고 바깥으로 끌면 방이 커져요'],
  ['지붕 고르기', '오른쪽에서 마음에 드는 지붕을 눌러 보세요'],
  ['가구 놓기', '오른쪽에서 가구를 하나 눌러 보세요'],
]
function teach(n) {
  dialog.close()
  if (n < 2) {
    openShelf('방')
    builder.use(n ? 'pick' : 'room')
  } else openShelf(n === 2 ? '지붕' : '소파·의자')
  guide = n
  calm = 0
  render()
}
function coach() {
  const [title, text] = lessons[guide]
  return (
    '<section class="coach float"><em>' +
    (guide + 1) +
    '</em><div><h2>' +
    title +
    '</h2><p>' +
    text +
    '</p></div>' +
    (guide === 1 || guide === 2
      ? button('lesson:' + (guide + 1), null, '다음', '다음', 'primary')
      : '') +
    button('lesson:off', X, '', '그만 배우기') +
    '</section>'
  )
}
function learned(before, h) {
  if (guide === 0 && !isLot(h)) teach(1)
  else if (guide === 3 && h.parts.length > before.parts.length) {
    guide = null
    render()
    game.cheer(s.mine)
    toast('내 집이 생겼어요! 이제 마음대로 꾸며 보세요')
  }
}
const hand = document.createElement('div')
hand.id = 'hand'
hand.innerHTML = svg(Pointer)
document.body.append(hand)
// It rests while the mouse is moving too: both would draw on the same spot in turn.
for (const event of ['pointerdown', 'pointermove'])
  addEventListener(event, () => (calm = performance.now() + 2500), true)
// A hand that shows the move, until the child starts to do it.
function point(now) {
  const on = (guide === 0 || guide === 1) && s.design && !builder.busy && !dialog.open && now > calm
  hand.className = on ? 'show' : ''
  if (!on) return builder.demonstrate(null)
  const t = (now % 2600) / 2600
  const k = Math.min(1, Math.max(0, (t - 0.12) / 0.6)),
    ease = k * k * (3 - 2 * k)
  let at
  if (!guide) {
    builder.demonstrate(ease)
    at = game.project(s.mine, -2.5 + 5 * ease, 0.2, -2 + 3.5 * ease)
  } else {
    const walls = layout(own().plans[0]).segments.filter((w) => w.v && w.normal > 0)
    const wall = walls.sort((a, b) => b.x - a.x)[0]
    if (!wall) return
    at = game.project(s.mine, wall.x + 1.5 * ease, 0.5, wall.z)
  }
  hand.style.transform = 'translate(' + at.x + 'px,' + at.y + 'px)'
  hand.style.opacity = t > 0.88 ? 0 : 1
}
function introduce() {
  modal(
    '내 땅이 생겼어요!',
    '<ol class="steps">' +
      [Square, Move, House, Sofa]
        .map((icon, i) => '<li>' + svg(icon) + '<b>' + lessons[i][0] + '</b></li>')
        .join('') +
      '</ol><p>빈 땅에 내 집을 지어요. 하나씩 따라 하면 금방 지을 수 있어요.</p>' +
      button('lesson:0', HousePlus, '집 짓기 시작', '집 짓기 시작', 'go'),
  )
}
function welcome() {
  modal(
    '내 땅이 생겼어요!',
    '<div class="twin"><div class="deed"><b>' +
      safe(nickname) +
      '의 집</b><span>' +
      plots[s.mine].name +
      '</span></div><div><p>다른 기기에서도 <b>이름을 누르고 비밀번호</b>만 넣으면 내 집이 열려요. 비밀번호는 친구에게 비밀!</p><p>짓는 동안에는 친구들에게 선물상자로 보여요. 다 지으면 <b>제출</b>을 눌러 짠 하고 공개해요.</p>' +
      (host
        ? '<p>이 마을을 처음 만들어서 관리자가 됐어요. 설정의 <b>우리 반 관리</b>에서 친구들의 비밀번호를 초기화하고 자리를 비울 수 있어요.</p>'
        : '') +
      button('lesson:0', null, '집 지으러 가기', '집 지으러 가기', 'go') +
      '</div></div>',
    'pair',
  )
}
function recoverForm(roomCode, name, message = '') {
  joining = { roomCode, name }
  modal(
    '내 집 찾기',
    '<div class="twin"><div><p>' +
      (message ||
        '‘' + safe(name) + '’의 집은 아직 비밀번호가 없어요. 전에 받은 코드 6자리를 넣어 주세요.') +
      '</p><p>코드를 모르면 선생님에게 비밀번호 초기화를 부탁해요. 그다음 이름을 다시 누르면 돼요.</p></div><form id="recoverForm">' +
      lobby.slots('recover', '', 'minlength="6" maxlength="6" aria-label="코드 6자리"') +
      '<button class="go">내 집 열기</button>' +
      button('join', null, '이름 다시 고르기', '이름 다시 고르기', 'plain') +
      '</form></div>',
    'pair',
  )
  $('#recoverForm input').focus()
}
function mapView() {
  modal(
    '마을 지도',
    button('overview', MapIcon, '마을 전경 보기', '마을 전경 보기', 'primary wide') +
      '<br><br>' +
      button('square', MapPin, '연못 광장으로 이동', '연못 광장으로 이동', 'soft wide') +
      '<p>골목마다 다섯 채가 있어요. 방문할 집을 골라요.</p><div class="map">' +
      plots
        .map((p, i) =>
          button(
            'plot:' + i,
            null,
            '<small>' + p.name + '</small>' + safe(titleFor(i)),
            titleFor(i),
            i === s.mine && !teacher ? 'on' : '',
            // A gift box can be admired from the street, though not opened.
            !canVisit(i) && !s.gifts[i],
          ),
        )
        .join('') +
      '</div>',
  )
}
function filters() {
  const option = (label, i, key, value) =>
    button(key + ':' + i, null, label, label, i === value ? 'on' : '')
  modal(
    '스타일 고르기',
    '<div class="options">' +
      styles.map((name, i) => option(name, i, 'style', style)).join('') +
      '</div><div class="row">' +
      button('clear', null, '모든 스타일') +
      button('close', Check, '선택 완료', '선택 완료', 'primary') +
      '</div>',
  )
}
// The house with the chosen thing in it.
function draft() {
  const { item, x, z, r, c, index } = selection
  let h = structuredClone(selection.base ?? own())
  if (item.room === -1) {
    // The wall with a veranda is built round the plan of the house.
    if (item.type === 'wall' && nth(item) === 8) h = asPlan(h)
    const { area } = selection
    const key = item.type === 'facade' && area === 1 ? 'upperFacade' : item.type
    // The outside of one wall after the other is painted by hand.
    if (area === 'each') return h
    const same = h[key] === nth(item) && (h.tint[key] ?? null) === (c ?? null) && !selection.whole
    if (['facade', 'wall'].includes(item.type) && !same && h.plans && !h.raw)
      h.plans = h.plans.map((p, i) => {
        if (area !== undefined && area !== Math.min(i, 1)) return p
        const { skins: _, ...rest } = p
        return rest
      })
    if (item.type === 'facade' && area === 0) {
      h.upperFacade ??= h.facade ?? -1
      h.tint.upperFacade ??= h.tint.facade
    } else if (item.type === 'facade' && area === undefined) {
      delete h.upperFacade
      delete h.tint.upperFacade
    }
    if (selection.room != null) return paintRoom(h, s.level, item.type, selection.room, nth(item), c)
    if (h.rooms) h.rooms = h.rooms.filter((r) => r.type !== item.type)
    if (h.off) h.off = h.off.filter((at) => !at.startsWith(item.type + ':'))
    h[key] = nth(item)
    if (item.type === 'roof') delete h.roofless
    if (item.type === 'wall') {
      delete h.facade
      delete h.upperFacade
    }
    h.tint[key] = c
    return h
  }
  const p = part(item.id, x, z, r, c)
  if (indoorsAt()) p.level = s.level
  if (index === undefined) h.parts.push(p)
  else {
    // What stands on a table goes along with it.
    const was = own().parts[index]
    for (const i of riders(index)) {
      h.parts[i].x += x - was.x
      h.parts[i].z += z - was.z
    }
    h.parts[index] = p
  }
  return h
}
const indoorsAt = () => !!own().plans && s.cut && s.level > 0
const riders = (index) =>
  own().parts.flatMap((q, i) => (fit.rest(own(), q).on === own().parts[index] ? [i] : []))
// Puts the chosen thing on the free spot nearest to where it is wanted: on a wall, a table or the floor.
function park(x, z, how = {}) {
  const { item, r, index } = selection
  const along = index === undefined ? [] : [index, ...riders(index)]
  const others = own().parts.filter((_, i) => !along.includes(i))
  const p = part(item.id, x, z, r)
  if (indoorsAt()) p.level = s.level
  const spot = fit.seat(own(), p, others, how)
  if (spot) Object.assign(selection, { x: spot.x, z: spot.z, r: spot.r })
  return !!spot
}
// A quarter turn. What hangs on a wall goes to the next wall round.
function turnRound() {
  const { r, x, z, index } = selection,
    onWall = fit.rest(own(), own().parts[index]).wall
  for (let i = 1; i <= 4; i++) {
    selection.r = (r + i) % 4
    if (park(x, z, { turn: selection.r, onWall })) return putDown()
  }
  selection.r = r
  toast('돌릴 자리가 없어요')
}
// Writes the chosen thing where it stands now. It stays chosen.
function putDown() {
  const held = selection,
    before = own(),
    trying = variant,
    h = draft()
  s.preview = null
  if (JSON.stringify(h) === JSON.stringify(before)) return render()
  change(h)
  if (own() === before) return render()
  const index = held.index ?? own().parts.length - 1,
    { x, z } = own().parts[index]
  selection = { ...held, index, x, z }
  // The other shapes stay on show, to try one after another.
  variant = trying
  render()
}
function scrap(index) {
  const h = structuredClone(own())
  h.parts.splice(index, 1)
  change(h)
}
// One more of the chosen thing beside it. Pressed again, the row goes on.
function again() {
  const was = selection,
    { item, r, c, x, z } = was,
    size = fit.size(item.id, r)
  const step =
    was.step ?? (r % 2 ? { x: 0, z: size.z1 - size.z0 + 0.1 } : { x: size.x1 - size.x0 + 0.1, z: 0 })
  selection = { item, r, c, x, z, step, moved: true }
  if (park(x + step.x, z + step.z)) return putDown()
  selection = was
  toast('더 놓을 자리가 없어요')
}
// Roofs, walls and the like change at once. Undo brings the old one back.
function install() {
  const held = selection
  const h = draft()
  if (JSON.stringify(h) !== JSON.stringify(own())) change(h)
  selection = held
  render()
}
function choose(item, index) {
  const was = selection
  if (item.type === 'window' || item.type === 'door') {
    // Shown on the plan, where it is hung by hand.
    const name = item.type === 'window' ? '창문' : '문'
    if (!holes() || here() !== name || query) openShelf(name)
    return setLook({ i: nth(item) })
  }
  if (!variant) reset()
  tool = ''
  // The shelf goes along with a thing pressed in the house.
  if (index !== undefined && !variant) {
    ;[tab, shelf[tab]] = [...shelfAt(shelfOf(item))]
    query = ''
    style = -1
  }
  leaveDesign()
  s.cut = lining.includes(item.type) || (item.room >= 0 && item.room !== 5)
  if (!s.cut) s.level = 0
  if (item.type === 'facade' && (piecewise || isRaw())) {
    selection = { item, area: 'each', c: null }
    return render()
  }
  if (item.room < 0) {
    // Pressing what is there already is for its colours, so the rest stays as it is.
    const kept = installed(item)
    const room = byRoom(item.type) ? roomNow() : null
    if (room === null && isRaw() && lining.includes(item.type)) {
      render()
      return toast('방을 먼저 만들어요')
    }
    const c = room !== null ? finishAt(own(), s.level, item.type)(room).c : own().tint[item.type]
    selection = { item, base: own(), kept, room, fresh: true, c: kept ? (c ?? null) : null }
    return install()
  }
  const p = own().parts[index] ?? (variant ? was : null)
  selection = {
    item,
    index: variant ? was.index : index,
    c: p?.c ?? null,
    r: p?.r ?? 0,
    x: p?.x,
    z: p?.z,
    moved: variant && was.moved,
  }
  if (selection.index !== undefined) {
    if (!variant) return render()
    if (park(selection.x, selection.z)) return putDown()
    selection = was
    render()
    return toast('이 모양은 커서 놓을 자리가 없어요')
  }
  let at = s.cut ? { x: 0, z: 0.45 } : { x: -3.5, z: 3.5 }
  if (s.cut && own().plans) at = middleOf(planAt(own().plans, s.level), at)
  // Walls that stand tall in this view come first.
  const first =
    s.cut &&
    own().plans &&
    farWalls(planAt(own().plans, s.level), s.facing ?? Math.floor(s.yaw / (Math.PI / 2)))
  if (at && park(at.x, at.z, { auto: true, first })) {
    const { on, wall } = fit.rest(own(), {
      ...part(item.id, selection.x, selection.z, selection.r),
      level: s.level,
    })
    putDown()
    if (s.cut && isSmall(item) && !on && !wall) toast('책상이나 식탁 위로 끌어 올릴 수 있어요')
    return
  }
  const hook = hanger(item)
  reset()
  render()
  toast(
    hook && at
      ? '걸 자리가 없어요. 창문 없는 벽을 비워 주세요'
      : at
        ? '놓을 자리가 없어요. 방을 넓히거나 다른 물건을 치워 주세요'
        : '방을 먼저 만들어요',
  )
}
// The floor tile nearest to a point, for houses that are not under their own middle.
function middleOf(plan, at) {
  let best = null
  for (let x = -4.75; x < 5; x += 0.5)
    for (let z = -3.75; z < 4; z += 0.5) {
      const gap = Math.hypot(x - at.x, z - at.z)
      if ((!best || gap < best.gap) && onFloor(plan, x, z)) best = { x, z, gap }
    }
  return best
}
// What is on a shelf belongs indoors, outdoors, in both, or on the plan. The view goes along.
function lookWhere(plan = false) {
  const name = here(),
    use = !query && buildingWith[name]
  if (use && (plan || !hung[name] || isLot(own()))) {
    enterDesign()
    builder.use(isLot(own()) ? 'room' : use)
    if (use === 'stair' && over(s.level) === null) s.level = 1
    return
  }
  leaveDesign()
  if (isLot(own())) s.cut = false
  if (isLot(own()) || query) return
  if (tab === 2 || tab === 4 || ['벽지', '바닥'].includes(name)) s.cut = true
  else if (tab) {
    s.cut = false
    if (name !== '천장') s.level = 0
  }
}
function browse(n) {
  if (n === 5 && tab !== 5) {
    s.pitch = 0.35
    s.zoom = 1
  }
  tab = n
  query = ''
  folded = false
  reset()
  builder.clear()
  lookWhere()
  render()
}
function openShelf(name) {
  const [to, i] = shelfAt(name)
  shelf[to] = i
  browse(to)
}
function historyStep(from, to) {
  if (!from.length) return
  to.push(own())
  s.houses[s.mine] = from.pop()
  // Whoever paints the walls by hand goes on doing so.
  const held = selection?.area === 'each' ? selection : null
  if (!s.design && !planAt(own().plans, s.level).edges.length) s.level = 0
  if (s.design && isLot(own())) {
    s.level = 0
    builder.use('room')
  }
  reset()
  selection = held
  sync()
  render()
}
function slide(by) {
  const page = Math.min(slides().length - 1, Math.max(0, pageNow() + by))
  if (page === lesson.page) return
  lesson.page = page
  send({ type: 'lesson', page })
  drawBoard()
  drawControl()
}
function action(id, arg) {
  const n = Number(arg)
  if (captive() || (presenting && !['slide', 'present', 'stage', 'openAll', 'close'].includes(id)))
    return
  if (homebound() && outdoors.includes(id)) return toast('구경 시간이 되면 선생님이 마을을 열어 줘요')
  switch (id) {
    case 'close':
      dialog.close()
      break
    case 'settings':
      settings()
      break
    case 'demoPlan':
      location.search = '?demo=exterior'
      break
    case 'demo':
      location.search = demo ? '' : '?demo=modern'
      break
    case 'home':
      if (demo) location.search = ''
      else {
        dialog.close()
        showFront()
      }
      break
    case 'join':
      dialog.close()
      if (!front) showFront()
      if (joining) {
        const { roomCode } = joining
        joining = null
        toWho(roomCode)
        break
      }
      lobby.go('code')
      render()
      break
    case 'toWho':
      toWho(lobby.at().code)
      break
    case 'itsMe': {
      const { name, by } = lobby.at().list[n]
      if (by === 'code') recoverForm(lobby.at().code, name)
      else toStep(by === 'pin' ? 'pin' : 'newPin', { name, pin: '' })
      break
    }
    case 'firstTime':
      toStep('name', { name: '' })
      break
    case 'forgot':
      toast('선생님에게 비밀번호 초기화를 부탁해요. 그다음 이름을 다시 눌러요')
      break
    case 'newPin':
      pinForm()
      break
    case 'unpin':
      if (!online) toast('다시 연결된 뒤에 눌러 주세요')
      else {
        deskAsked = true
        send({ type: 'unpin', id: n })
        toast('이름을 누르고 비밀번호를 새로 정하라고 알려 주세요')
      }
      break
    case 'toTitle':
      lobby.go('title')
      render()
      break
    case 'toCode':
      lobby.go('code', { code: '' })
      render()
      break
    case 'digit': {
      const input = $('.front .slots input')
      if (arg === 'abc') {
        input.inputMode = 'text'
        input.blur()
        input.focus()
        break
      }
      input.value = arg === 'back' ? input.value.slice(0, -1) : (input.value + arg).slice(0, input.maxLength)
      typed(input)
      break
    }
    case 'teacher':
      deskForm()
      break
    case 'rooms':
      roomsForm()
      break
    case 'language':
      location.href = english ? '/' : '/en/'
      break
    case 'signIn':
      enterAccount().then((ok) => ok && refreshForms())
      break
    case 'signOut':
      signOut()
      break
    case 'keep':
      keepVillage(arg)
      break
    // With a code from the list of villages, without one from inside the village.
    case 'closeVillage': {
      const people = arg ? account?.rooms?.find((r) => r.code === arg)?.people : members.length
      modal(
        '마을 지우기',
        '<p><b>' +
          safe(arg || code) +
          '</b> ' +
          (people === undefined
            ? '마을과 학생들의 집, 편지가 모두 지워져요. 되돌릴 수 없어요.'
            : '마을과 학생 ' + people + '명의 집, 편지가 모두 지워져요. 되돌릴 수 없어요.') +
          '</p>' +
          button(arg ? 'rooms' : 'members', null, '아니요', '아니요', 'soft wide') +
          '<br><br>' +
          button(
            'villageClosed' + (arg ? ':' + safe(arg) : ''),
            Trash2,
            '마을 지우기',
            '마을 지우기',
            'wide drop',
          ),
      )
      break
    }
    case 'villageClosed':
      arg ? dropListed(arg) : dropVillage()
      break
    case 'keyForm':
      lobby.keyForm()
      break
    case 'manage':
      dialog.close()
      manage(arg)
      break
    case 'resume': {
      const last = read('room', null)
      last.teacher ? manage(last.code) : connect(last.code, last.name)
      break
    }
    case 'solo': {
      const kept = read(saveKey, null)
      if (kept && !isLot(kept) && !arg) {
        modal(
          '혼자 짓기',
          '<p>짓던 집이 있어요.</p>' +
            button('solo:old', House, '짓던 집 이어서 짓기', '짓던 집 이어서 짓기', 'go wide') +
            button('solo:new', HousePlus, '빈 땅에서 새로 짓기', '빈 땅에서 새로 짓기', 'plain wide') +
            '<p class="hint">새로 짓기 시작하면 짓던 집은 사라져요.</p>',
        )
        break
      }
      dialog.close()
      disconnect()
      front = false
      if (arg === 'new') {
        history = [own()]
        s.houses[s.mine] = vacant()
      }
      changeMode(false)
      if (isLot(own())) introduce()
      break
    }
    case 'claim':
      choosing.spot = n
      // Fly down for a closer look, leaving room for the card at the side.
      s.fullMap = false
      s.zoom = 1.15
      s.pitch = 0.8
      s.yaw = 0.3
      s.pos = { x: plots[n].x + (lying() ? 5 : 0), z: plots[n].z + 1 }
      render()
      break
    case 'unclaim':
      choosing.spot = null
      overview(true)
      break
    case 'settle':
      send({ name: choosing.name, token: choosing.token, newPin: choosing.newPin, plot: choosing.spot, light: true })
      break
    case 'copyLink': {
      const { link } = deskNow()
      navigator.clipboard?.writeText(link).then(
        () => toast('초대 링크를 복사했어요'),
        () => prompt('이 주소를 복사하세요', link),
      ) ?? prompt('이 주소를 복사하세요', link)
      break
    }
    case 'lock':
      send({ type: 'settings', locked: !desk.locked })
      break
    case 'showKey':
      modal(
        '관리 코드',
        '<p>다른 기기에서 이 마을을 관리할 때 방 코드와 함께 써요. 학생에게 보이지 않게 적어 두세요.</p><strong class="code small">' +
          safe(teacher) +
          '</strong><br>' +
          button('members', null, '돌아가기', '돌아가기', 'soft wide'),
      )
      break
    case 'save':
      modal(
        '저장 정보',
        '<p>' +
          (code
            ? '방 코드 <b>' +
              safe(code) +
              '</b> · ' +
              safe(nickname) +
              '<br>' +
              saveStatus +
              '<br>이 브라우저로 돌아오면 바로 이어서 지어요. 다른 기기에서는 이름을 누르고 비밀번호를 넣어요.</p>' +
              button('newPin', KeyRound, '비밀번호 바꾸기', '비밀번호 바꾸기', 'soft wide') +
              '<p>'
            : '내 집은 이 브라우저에 자동 저장돼요. 우리 반에 입장하면 학급용 집을 따로 지을 수 있어요.') +
          '</p>' +
          (code ? '' : button('join', Users, '우리 반 입장', '우리 반 입장', 'primary wide')),
      )
      break
    case 'members':
      if (!online) toast('다시 연결된 뒤에 열어 주세요')
      else {
        deskAsked = true
        send({ type: 'members' })
      }
      break
    case 'evict': {
      const m = members.find((m) => m.id === n)
      modal(
        '자리 비우기',
        '<p><b>' +
          safe(m.name) +
          '</b>의 집을 지우고 자리를 비워요. 지운 집은 되돌릴 수 없어요.</p>' +
          button('members', null, '아니요', '아니요', 'soft wide') +
          '<br><br>' +
          button('evicted:' + n, Trash2, '집을 지우고 비우기', '집을 지우고 비우기', 'wide'),
      )
      break
    }
    // From the page where the class comes in. Someone with nothing built yet goes at once.
    case 'kick': {
      const house = s.houses[n]
      if (!names[n]) break
      if (house && isLot(house) && !house.parts.length) {
        action('kicked', arg)
        break
      }
      modal(
        '학생 내보내기',
        '<p><b>' +
          safe(names[n]) +
          '</b>의 집도 함께 지워져요. 지운 집은 되돌릴 수 없어요.</p>' +
          button('close', null, '아니요', '아니요', 'soft wide') +
          '<br><br>' +
          button('kicked:' + n, Trash2, '집을 지우고 내보내기', '집을 지우고 내보내기', 'wide drop'),
      )
      break
    }
    case 'kicked':
      dialog.close()
      if (!online) toast('다시 연결된 뒤에 눌러 주세요')
      else if (names[n]) {
        send({ type: 'evict', id: n, name: names[n] })
        toast('내보냈어요: ' + names[n])
      }
      break
    case 'evicted':
      if (!online) toast('다시 연결된 뒤에 눌러 주세요')
      else {
        deskAsked = true
        send({ type: 'evict', id: n, name: members.find((m) => m.id === n).name })
      }
      break
    case 'newcomer':
      dialog.close()
      connect(joining.roomCode, joining.name, { newPin: joining.newPin })
      break
    case 'rename':
      dialog.close()
      connect(joining.roomCode, joining.name, { from: joining.from, newPin: joining.newPin })
      break
    case 'sound':
      sound = !sound
      store('sound', sound)
      render()
      break
    case 'build':
      if (s.showcase && near === s.mine) {
        changeMode(false)
        browse(5)
        break
      }
      changeMode(false)
      break
    case 'walk':
      changeMode(true)
      break
    case 'map':
      mapView()
      break
    case 'toMap':
      backToMap()
      break
    case 'fit':
      overview(true)
      break
    case 'overview':
      dialog.close()
      overview(true)
      break
    case 'visit':
      visit(s.mine)
      break
    case 'square':
      dialog.close()
      visit(12)
      s.pos = { x: plots[12].x + 1, z: plots[12].z + 5.4 }
      s.yaw = Math.PI - 0.3
      s.pitch = -0.21
      render()
      break
    case 'plot':
      dialog.close()
      visit(n)
      break
    case 'enter':
      enter()
      break
    case 'open':
      change({ ...own(), open: !own().open })
      settings()
      break
    case 'unwrap':
      if (isLot(own())) return toast('집을 먼저 지어 주세요')
      if (doorless(own())) {
        modal(
          '문이 없어요!',
          '<p>친구들이 집에 들어올 수 있게 바깥문을 하나 달아 주세요.</p>' +
            button('shelf:문', DoorOpen, '문 달기', '문 달기', 'primary wide'),
        )
        break
      }
      modal(
        '집을 제출할까요?',
        (homebound()
          ? '<p>선생님에게 다 지었다고 알려요. 구경 시간이 되면 친구들도 내 집을 볼 수 있어요. 제출한 뒤에도 계속 고칠 수 있어요.</p>'
          : '<p>선물상자가 열리고 친구들이 내 집을 볼 수 있어요. 공개한 뒤에도 계속 고칠 수 있어요.</p>') +
          button('unwrapped', Send, '제출하기', '제출하기', 'primary wide') +
          '<br><br>' +
          button('close', null, '더 지을래요', '더 지을래요', 'soft wide'),
      )
      break
    case 'submitted':
      modal(
        '집을 제출했어요!',
        '<p>구경 시간이 되면 모두의 선물상자가 함께 열려요. 그동안 더 꾸며도 돼요. 고친 것도 그대로 저장돼요.</p>' +
          button('close', Hammer, '더 꾸미기', '더 꾸미기', 'primary wide') +
          '<br><br>' +
          button('wrap', null, '제출 취소', '제출 취소', 'soft wide'),
      )
      break
    case 'unwrapped':
    case 'wrap':
      dialog.close()
      if (!online) toast('다시 연결된 뒤에 눌러 주세요')
      else {
        // The house as it stands now goes first.
        if (light) saver.flush()
        send({ type: 'wrap', on: id === 'wrap' })
        if (id === 'wrap')
          toast(
            homebound()
              ? '제출을 취소했어요. 다 지으면 다시 제출해 주세요'
              : '다시 포장했어요. 친구들에게는 선물상자로 보여요',
          )
      }
      break
    case 'mood':
      mood = arg
      store('mood', mood)
      game.setMood(mood)
      settings()
      break
    case 'effects':
      effects = arg
      store('effects', effects)
      setEffects()
      settings()
      break
    case 'console':
      consoleOpen = !consoleOpen
      store('console', consoleOpen)
      drawControl()
      if (s.fullMap) overview(true)
      break
    case 'tool':
      extra = extra === arg ? null : arg
      drawControl()
      if (extra) $('#control').scrollTop = 9999
      break
    case 'spot':
      flyTo(n)
      break
    case 'lessonNo': {
      const next = (lesson.n ?? 0) + n
      send({ type: 'lesson', n: next < 1 ? null : Math.min(99, next) })
      break
    }
    case 'timer':
      send({ type: 'lesson', clock: Number.isNaN(n) ? arg : n })
      break
    case 'stage': {
      const late = Object.keys(names).filter((i) => s.gifts[i])
      if (n === lesson.stage) break
      if (n < 3 || !late.length) action('openAll', n)
      else
        modal(
          '아직 제출 안 한 학생 ' + late.length,
          '<p class="names">' +
            late.map((i) => '<span>' + safe(names[i]) + '</span>').join('') +
            '</p><p>지금 열면 이 학생들의 집은 선물상자로 남아요. 제출하면 그때 열려요.</p>' +
            button('close', null, '더 기다리기', '더 기다리기', 'primary wide') +
            '<br><br>' +
            button('openAll:3', null, '그래도 구경 열기', '그래도 구경 열기', 'soft wide'),
        )
      break
    }
    case 'openAll':
      dialog.close()
      presenting = false
      if (!online) toast('다시 연결된 뒤에 눌러 주세요')
      else send({ type: 'lesson', stage: n })
      drawBoard()
      break
    case 'hold':
      send({ type: 'lesson', hold: arg === 'free' ? null : arg })
      break
    case 'present':
      presenting = arg === 'on'
      if (presenting) send({ type: 'members' })
      drawBoard()
      break
    case 'slide':
      slide(n)
      break
    case 'deckEdit':
      keepDraft()
      script = { deck: structuredClone(slides()), at: pageNow(), fresh: [] }
      script.was = JSON.stringify(script.deck)
      editDeck()
      break
    case 'deckPick':
      editDeck(n)
      break
    case 'deckAdd':
      if (script.deck.length < mostSlides) script.deck.splice(script.at + 1, 0, { title: '', body: '' })
      editDeck(script.at + 1)
      $('#slideForm input').focus()
      break
    case 'deckDrop':
      if (script.deck.length > 1) script.deck.splice(script.at, 1)
      editDeck(script.at)
      break
    case 'deckMove': {
      const to = script.at + n
      if (!script.deck[to]) break
      script.deck.splice(to, 0, ...script.deck.splice(script.at, 1))
      editDeck(to)
      break
    }
    case 'deckBare':
      delete script.deck[script.at].pic
      delete script.deck[script.at].art
      editDeck()
      break
    case 'deckReset':
      script.deck = readyDeck()
      editDeck(0)
      break
    case 'quota':
      send({ type: 'lesson', quota: n })
      break
    case 'mail':
      openMail()
      render()
      break
    case 'unpost':
      send({ type: 'unpost', id: n })
      break
    case 'letter': {
      const left = teacher ? Infinity : lesson.quota - written()
      if (left < 1) toast('정해진 수만큼 다 썼어요')
      else klass.paper(n, 0, left)
      break
    }
    case 'kind': {
      const form = $('#letterForm')
      klass.paper(
        Number(form.dataset.house),
        n,
        teacher ? Infinity : lesson.quota - written(),
        form.text.value,
      )
      break
    }
    case 'starter': {
      const { text } = $('#letterForm')
      text.value =
        (text.value ? text.value.trimEnd() + ' ' : '') +
        klass.starter(Number($('#letterForm').dataset.kind), n)
      text.focus()
      break
    }
    case 'findBox': {
      const to = emptiest()
      if (to === undefined) toast('아직 완성된 친구 집이 없어요')
      else {
        dialog.close()
        visit(to)
      }
      break
    }
    case 'lesson':
      if (arg === 'off') {
        guide = null
        render()
      } else teach(n)
      break
    case 'raze':
      dialog.close()
      changeMode(false)
      change({ ...vacant(), open: own().open })
      break
    case 'empty':
      dialog.close()
      changeMode(false)
      s.cut = true
      change({ ...own(), parts: [], walls: [] })
      break
    case 'undo':
      historyStep(history, future)
      noises.play('erase')
      break
    case 'redo':
      historyStep(future, history)
      noises.play('place')
      break
    case 'cut':
      reset()
      s.cut = !s.cut
      if (buildingWith[here()]) lookWhere()
      render()
      break
    case 'level':
      if (s.walk) return goToFloor(s.inside, n)
      reset()
      // A floor that is not there yet is built first.
      if (!s.design && !hasFloor(n)) openShelf('방')
      // Back from outside, the shelf in view may be one for the plan.
      if (!s.design) lookWhere(true)
      builder.clear()
      s.cut = true
      s.level = n
      render()
      break
    case 'outside':
      reset()
      leaveDesign()
      if (here() === '천장') shelf[tab] = 0
      s.cut = false
      s.level = 0
      render()
      break
    case 'design': {
      // The storey in view, or that of the part just pressed.
      const level = fixture?.level || (s.cut ? s.level : 0)
      dialog.close()
      openShelf('방')
      if (!isLot(own())) s.level = level
      render()
      break
    }
    case 'use':
      if (!s.design) lookWhere(true)
      builder.use(arg)
      if (arg === 'stair' && over(s.level) === null) s.level = 1
      render()
      break
    case 'unpick':
      builder.clear()
      render()
      break
    case 'dropStair':
      builder.dropStair()
      render()
      break
    case 'fold':
      folded = !folded
      render()
      break
    case 'again':
      again()
      break
    case 'tint':
      tinted = arg
      render()
      break
    case 'match':
      matchLooks()
      break
    case 'spin':
      builder.turn()
      render()
      break
    case 'dropPicked':
      builder.erase()
      render()
      break
    case 'floor':
      builder.raise(n)
      if (s.design) s.level = n
      render()
      break
    case 'erase': {
      const done = erasing()
      reset()
      if (done) lookWhere(s.design)
      else if (s.cut || s.design) {
        enterDesign()
        builder.use('erase')
      } else tool = 'erase'
      render()
      break
    }
    case 'in':
    case 'out': {
      if (s.aerial) {
        fly({ zoom: (flight?.zoom ?? s.zoom) * (id === 'in' ? 1.35 : 1 / 1.35) })
        break
      }
      const lens = s.gaze ?? s
      lens.zoom = Math.min(2.3, Math.max(0.68, lens.zoom * (id === 'in' ? 1.16 : 1 / 1.16)))
      game.draw(seen())
      break
    }
    case 'ccw':
    case 'cw':
      if (s.aerial) {
        fly({ yaw: (flight?.yaw ?? s.yaw) + ((id === 'ccw' ? 1 : -1) * Math.PI) / 8 })
        break
      }
      ;(s.gaze ?? s).yaw += ((id === 'ccw' ? 1 : -1) * Math.PI) / 8
      game.draw(seen())
      break
    case 'higher':
    case 'lower':
      lean(leaning(), id === 'higher' ? 0.17 : -0.17)
      game.draw(seen())
      break
    case 'praise':
      praiseCard(s.inside ?? near)
      break
    case 'praised':
      praiseCard(s.mine)
      break
    case 'stick': {
      const house = Number(dialog.dataset.house)
      if (!online) toast('다시 연결된 뒤에 눌러 주세요')
      else {
        noises.play('praise')
        send({ type: 'praise', id: house, kind: praisesOf(house).get(me()) === n ? null : n })
      }
      break
    }
    case 'nextHouse': {
      const [next] = unpraised().filter((i) => i !== Number(dialog.dataset.house))
      dialog.close()
      if (next !== undefined) visit(next)
      break
    }
    case 'showcase':
      showcase(s.walk ? near : s.mine)
      break
    case 'street':
      visit(near)
      break
    case 'center':
      if (s.gaze) {
        s.gaze = null
        return render()
      }
      if (s.showcase) return showcase(near)
      if (s.aerial) {
        overview()
        break
      }
      s.zoom = 1
      s.tilt = 0
      s.pitch = s.walk ? -0.1 : 0.56
      s.yaw = s.walk ? 0 : s.design ? 0.06 : 0.475
      game.draw(seen())
      break
    case 'tab':
      browse(n)
      break
    case 'back':
      if (variant) {
        variant = false
        render()
      } else browse(tab)
      break
    case 'shelf':
      if (dialog.open) dialog.close()
      openShelf(arg)
      break
    case 'filter':
      filters()
      break
    case 'style':
    case 'clear':
      dialog.close()
      style = id === 'clear' || style === n ? -1 : n
      reset()
      render()
      break
    case 'search':
      modal(
        '물건 찾기',
        '<form id="searchForm"><input name="term" placeholder="예) 소파, 기와, 벚나무" value="' +
          safe(query) +
          '" required maxlength="24"><button class="primary wide">찾기</button></form>',
      )
      break
    case 'heart': {
      const key = arg ?? selection.item.id
      saved = saved.includes(key) ? saved.filter((i) => i !== key) : [...saved, key]
      store('favorites', saved)
      render()
      break
    }
    case 'item':
      choose(lookup[arg])
      break
    case 'color':
      if (holes()) {
        const part = tintNow(lookNow())
        setLook({ [part]: lookNow()[part] === colors[n] ? null : colors[n] })
        break
      }
      if (!selection) choose(current())
      // With the eraser out, a window or door is taken in hand first.
      if (!selection) return holes() ? action(id, arg) : undefined
      selection.c = selection.c === colors[n] ? null : colors[n]
      selection.wipe = false
      selection.item.room < 0 ? install() : putDown()
      break
    case 'turn':
      turnRound()
      break
    case 'cancel':
      reset()
      render()
      break
    case 'variants':
      variant = !variant
      render()
      break
    case 'nextRoom': {
      const rooms = roomsOf(planAt(own().plans, s.level))
      const at = rooms.findIndex((r) => r.has(roomNow()))
      ;[lastRoom] = rooms[(at + 1) % rooms.length]
      reset()
      s.gaze = null
      render()
      break
    }
    case 'span':
      if (!selection) choose(current())
      roomwise = arg === 'room'
      selection.room = roomwise ? roomNow() : null
      install()
      break
    case 'clad':
      if (!selection) choose(current())
      piecewise = arg === 'each' || arg === 'none'
      if (piecewise) {
        const { item, c } = selection
        selection = { item, area: 'each', c, wipe: arg === 'none' && !selection?.wipe }
        render()
        break
      }
      selection = { ...selection, area: arg === 'all' ? undefined : n, whole: true, wipe: false }
      install()
      break
    case 'bare':
      if (byRoom(arg)) change(paintRoom(own(), s.level, arg, roomNow(), -1))
      else strip(arg)
      break
    case 'roofless': {
      const h = asPlan(own())
      change({ ...h, roofless: h.roofless ? undefined : true })
      break
    }
    case 'posts': {
      const { wall, ...tint } = own().tint
      change({ ...own(), wall: 0, tint })
      break
    }
    case 'frame': {
      change({ ...asPlan(own()), framed: n ? true : undefined })
      break
    }
    case 'panes':
      setLook({ bare: lookNow().bare ? undefined : true })
      break
    case 'plain':
      change({ ...own(), plain: n ? true : undefined })
      break
    case 'rail':
      change({ ...own(), rail: n || undefined })
      break
    case 'drop':
      dropFixture(arg === 'all')
      break
    case 'reshape': {
      const { kind, level, at } = fixture
      let { id } = fixture
      openShelf(homeOf[kind])
      if (kind === 'doors' || kind === 'windows')
        id ??= holeNear(planAt(asPlan(own()).plans, level || 0), kind, at) ?? null
      if (s.design || hanging()) {
        if (s.design) s.level = level || 0
        if (id !== null || kind === 'stair')
          builder.pick({ kind, id, ...(kind === 'stair' && { from: level || 0 }) }, level || 0)
        render()
      }
      break
    }
    case 'scrap': {
      scrap(selection.index)
      break
    }
  }
}
// Six digits is a whole code, so carry on without another press.
function typed(input) {
  lobby.type(input)
  if (!front || dialog.open) return
  const { value } = input,
    { step } = lobby.at()
  if (step === 'code' ? !/^\d{6}$/.test(value) : step !== 'pin' || value.length < 4) return
  setTimeout(() => {
    const now = lobby.at()
    if (!front || now.step !== step || now.busy || now[step] !== value) return
    step === 'code' ? toWho(value) : unlock()
  }, 320)
}
function toStep(step, more) {
  lobby.go(step, more)
  render()
  // On a touch screen the pad below is used, so the keyboard stays away.
  if (step === 'name' || matchMedia('(pointer: fine)').matches) $('.front form input')?.focus()
}
// Asks the village who lives there, so that a child who comes back only presses their name.
function toWho(roomCode, message = '') {
  lobby.go('who', { code: roomCode, name: '', pin: '', list: null, message })
  render()
  const here = () => front && lobby.at().step === 'who' && lobby.at().code === roomCode && !lobby.at().list
  const ws = new WebSocket(
    (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/room/' + roomCode,
  )
  const failed = (e) => {
    clearTimeout(late)
    ws.onclose = null
    ws.close()
    if (!here()) return
    if (e?.code === 4008) again('그런 마을이 없어요. 방 코드를 확인하세요.')
    else again('마을에 연결하지 못했어요. 다시 해 주세요.')
  }
  const again = (words) => toStep('code', { code: '', message: words })
  const late = setTimeout(failed, 12000)
  ws.onopen = () => ws.send(JSON.stringify({ type: 'who' }))
  ws.onclose = failed
  ws.onmessage = (e) => {
    clearTimeout(late)
    ws.onclose = null
    ws.close()
    if (!here()) return
    const { list, locked } = JSON.parse(e.data)
    list.sort((a, b) => a.name.localeCompare(b.name, 'ko'))
    if (!list.length && !locked) return toStep('name', { list, message })
    lobby.go('who', { list, locked, message })
    render()
  }
}
const takenName = '이미 있는 이름이에요. 내 집이면 이름을 누르고, 아니면 다른 별명을 써요.'
function unlock() {
  const { code: roomCode, name, pin } = lobby.at()
  if (pin.length < 4) return
  lobby.go('pin', { busy: true })
  render()
  connect(roomCode, name, { pin })
}
document.addEventListener('input', (e) => {
  if (e.target.closest('.slots')) typed(e.target)
  else if (e.target.closest('#nameForm')) lobby.at().name = e.target.value
})
$('main').addEventListener('submit', (e) => {
  e.preventDefault()
  const { code: roomCode, name, pin, list } = lobby.at()
  if (e.target.id === 'codeForm') return toWho(roomCode)
  if (e.target.id === 'pinStep') return unlock()
  if (e.target.id === 'nameForm') {
    if (!name.trim()) return
    if (!roomCode) return action('toCode')
    const taken = list?.some((m) => m.name === name.trim())
    if (taken) return toWho(roomCode, takenName)
    return toStep('newPin', { name: name.trim(), pin: '' })
  }
  if (pin.length < 4) return
  e.target.querySelector('input').blur()
  lobby.go('newPin', { busy: true })
  render()
  // A name from the list whose password was cleared is that child's own house.
  if (list?.some((m) => m.name === name)) connect(roomCode, name, { newPin: pin })
  else enterRoom(roomCode, name, pin)
})
document.addEventListener('click', (e) => {
  const key = e.target.closest('[data-do]')?.dataset.do
  if (!key) return
  action(...key.split(':'))
  if (!/^(step|undo|redo)/.test(key)) noises.play('click')
})
$('#control').addEventListener('submit', (e) => {
  e.preventDefault()
  const data = new FormData(e.target)
  document.activeElement.blur()
  if (e.target.id === 'goalForm') {
    send({ type: 'lesson', goal: data.get('goal') })
    toast('학생들 화면에 보여요')
  } else send({ type: 'lesson', clock: Number(data.get('minutes')) })
})
dialog.addEventListener('submit', (e) => {
  e.preventDefault()
  if (e.target.id === 'slideForm') return
  const data = new FormData(e.target)
  dialog.close()
  if (e.target.id === 'letterForm') {
    if (!online) return toast('다시 연결된 뒤에 보내 주세요')
    send({
      type: 'letter',
      house: Number(e.target.dataset.house),
      kind: Number(e.target.dataset.kind),
      text: data.get('text'),
    })
    return toast('우체통에 넣었어요!')
  }
  if (e.target.id === 'searchForm') {
    browse(tab)
    query = data.get('term').trim()
    lookWhere()
    render()
  } else if (e.target.id === 'openForm') openVillage(data.get('mode'))
  else if (e.target.id === 'keyForm')
    connect(data.get('code').trim().toUpperCase(), '', {
      teacherKey: data.get('key').trim().toUpperCase(),
    })
  else if (e.target.id === 'pinForm') {
    if (!online) return toast('다시 연결된 뒤에 눌러 주세요')
    send({ type: 'pin', pin: data.get('pin') })
    toast('비밀번호를 정했어요')
  } else if (e.target.id === 'recoverForm') {
    connect(joining.roomCode, joining.name, { recover: data.get('recover') })
  }
})

// The pictures of the slide being written, without touching the words under the fingers.
function drawSlides() {
  const { deck: written, at } = script
  const tools = { safe, picture: pictureOf }
  $('.editor .preview').innerHTML = slideHtml(written[at], tools)
  for (const [i, el] of document.querySelectorAll('.editor li .slide').entries())
    el.outerHTML = slideHtml(written[i], tools)
}
dialog.addEventListener('input', (e) => {
  if (!script || !['title', 'body'].includes(e.target.name)) return
  script.deck[script.at][e.target.name] = e.target.value
  drawSlides()
})
async function addPicture(file) {
  if (!file) return
  const data = await shrink(file).catch(() => null)
  if (!script) return
  if (!data) return toast('이 그림은 열 수 없어요. 다른 그림을 골라 주세요')
  const id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
  pictures.set(id, data)
  script.fresh.push(id)
  script.deck[script.at].pic = id
  delete script.deck[script.at].art
  editDeck()
}
dialog.addEventListener('change', (e) => {
  if (e.target.name === 'picture') return addPicture(e.target.files[0])
  if (e.target.name === 'mode' && inviting()) send({ type: 'settings', mode: e.target.value })
})

function localPoint(e) {
  const point = game.point(
    e.clientX,
    e.clientY,
    s.cut ? 0.16 + (own().plans ? standOf(s.level) : 0) : 0.03,
  )
  if (!point) return
  const { x, z } = plots[s.mine]
  return { x: Math.round((point.x - x) * 4) / 4, z: Math.round((point.z - z) * 4) / 4 }
}
function hitWall(x, z, wall, r = 0.18) {
  return (
    x >= Math.min(wall.x, wall.dx) - r &&
    x <= Math.max(wall.x, wall.dx) + r &&
    z >= Math.min(wall.z, wall.dz) - r &&
    z <= Math.max(wall.z, wall.dz) + r
  )
}
function tap(e) {
  if (front || choosing) return
  if (s.design || s.gaze) return
  if (s.showcase) return
  if (s.aerial) {
    const p = game.point(e.clientX, e.clientY, 1.5)
    if (p) {
      const i = plots.findIndex((a) => Math.abs(a.x - p.x) < 8 && Math.abs(a.z - p.z) < 7.5)
      // The teacher stays on the map, free to move on to the next house.
      if (i >= 0) teacher ? flyTo(i) : showcase(i)
    }
    return
  }
  if (s.walk) {
    const p = game.point(e.clientX, e.clientY, s.inside !== null ? heightOf(s.level) : 0)
    if (p) walkingTo = p
    return
  }
  if (hanging()) {
    // Beside the walls: a thing in the garden is taken up, anything else lets go of the window.
    const hit = game.pickObject(e.clientX, e.clientY, s.mine)
    if (typeof hit === 'number') return choose(lookup[own().parts[hit].id], hit)
    builder.clear()
    return render()
  }
  const { x, z } = localPoint(e)
  if (tool === 'erase') {
    const h = structuredClone(own())
    let nearest = 0.99,
      index = -1
    h.parts.forEach((p, i) => {
      const distance = Math.hypot(p.x - x, p.z - z)
      if ((p.level ?? 0) === 0 && lookup[p.id].room === 5 && distance <= nearest) {
        index = i
        nearest = distance
      }
    })
    const hit = game.pickObject(e.clientX, e.clientY, s.mine)
    if (typeof hit === 'string' && !hit.startsWith('wall')) {
      touch(hit)
      dropFixture(false)
      tool = 'erase'
      return render()
    }
    if (typeof hit === 'number') index = hit
    if (index === -1) return toast(hit ? '벽은 집 안에서 지울 수 있어요' : '지울 물건을 눌러 주세요')
    scrap(index)
    tool = 'erase'
    render()
  } else if (selection?.item.room >= 0) {
    // Another thing is taken up instead. A rug is ground to stand on.
    const hit = game.pickObject(e.clientX, e.clientY, s.mine)
    const other = typeof hit === 'number' && hit !== selection.index && own().parts[hit]
    if (other && !(lookup[other.id].type === 'decor' && lookup[other.id].kind === 2))
      return choose(lookup[other.id], hit)
    if (Math.abs(x) > reach.x || z < -reach.back || z > reach.front)
      return toast('내 집과 마당 안에 놓아 주세요')
    if (!park(x, z, { limit: 1.6 })) return toast('여기엔 놓을 자리가 없어요')
    selection.moved = true
    putDown()
  } else if (!tool && selection?.room != null) {
    // Painting goes on from room to room with every press.
    const cell = edge(Math.floor(x * 2 + 10), Math.floor(z * 2 + 8))
    if (!layout(planAt(own().plans, s.level)).cells.has(cell))
      return toast('바꾸고 싶은 방의 바닥을 누르세요')
    lastRoom = cell
    // The first press says which room was meant, so the one that changed at once goes back.
    selection = {
      ...selection,
      base: selection.fresh ? selection.base : own(),
      room: cell,
      fresh: false,
    }
    install()
  } else if (!tool && !isLot(own())) {
    const hit = game.pickObject(e.clientX, e.clientY, s.mine)
    if (typeof hit === 'number') choose(lookup[own().parts[hit].id], hit)
    else if (hit) touch(hit)
    else if (fixture || selection) {
      reset()
      render()
    } else if (
      !s.cut &&
      Math.abs(x) < (own().width ?? 6) / 2 + 0.1 &&
      Math.abs(z) < (own().depth ?? 4.5) / 2 + 0.2
    )
      action('cut')
  }
}
// Where on the chosen thing the hand took hold, if it did.
function grab(e) {
  if (s.walk || s.design || !(selection?.item.room >= 0)) return null
  const at = game.pickObject(e.clientX, e.clientY, s.mine) === selection.index && localPoint(e)
  return at ? { x: at.x - selection.x, z: at.z - selection.z } : null
}
// Furniture under the hand on the plan, which can be taken up or rubbed out there too.
function thingAt(e) {
  if (!s.design || !['erase', 'pick'].includes(builder.tool)) return null
  const hit = game.pickObject(e.clientX, e.clientY, s.mine)
  return typeof hit === 'number' ? hit : null
}
// Covers the outer wall under the hand. A stroke is one change, so one undo takes it back.
function cover(e, stroke) {
  const hit = game.pickObject(e.clientX, e.clientY, s.mine, true)
  if (typeof hit !== 'string' || hit === 'roof' || hit === 'deck') return false
  const { x, y, z } = game.hitAt
  const level = floorHit(stroke.h.plans, y)
  const ids = wallPiece(stroke.h.plans[level], x, z)
  if (!ids) return false
  const { item, c, wipe } = selection
  const skin = wipe ? null : { i: nth(item), ...(c && { c }) }
  const now = stroke.h.plans[level].skins ?? {}
  if (ids.every((id) => JSON.stringify(now[id] ?? null) === JSON.stringify(skin))) return true
  const plans = [...stroke.h.plans]
  plans[level] = coverWall(plans[level], ids, skin)
  stroke.h = { ...stroke.h, plans }
  stroke.changed = true
  s.preview = stroke.h
  update()
  return true
}
// A door pressed among the windows brings the shelf of doors, and the other way round.
function followPicked() {
  const { picked, level } = builder
  if (!hanging() || !picked || picked.kind === hanging()) return
  const [to, i] = shelfAt(homeOf[picked.kind])
  tab = to
  shelf[to] = i
  builder.use(picked.kind)
  builder.pick(picked, level)
  render()
}
// A thing being dragged goes back to where it was.
function letGo() {
  if (drag?.stroke) {
    s.preview = null
    update()
  }
  if (!drag?.item || !drag.moved) return
  s.preview = null
  const { x, z, r } = own().parts[selection.index]
  Object.assign(selection, { x, z, r })
  update()
}
// Two fingers bring the view closer or further away.
const fingers = new Map()
let pinch = null
const spread = () => {
  const [a, b] = [...fingers.values()]
  return Math.max(20, Math.hypot(a.x - b.x, a.y - b.y))
}
function lift(e) {
  fingers.delete(e.pointerId)
  if (pinch && fingers.size < 2) {
    pinch = null
    if (s.aerial) remap(true)
  }
}
canvas.onpointerdown = (e) => {
  if (looking()) return
  if (e.pointerType === 'touch') {
    if (e.isPrimary) fingers.clear()
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (fingers.size === 2 && !front) {
      // The first finger was not drawing or turning after all.
      if (drag?.building) builder.cancel()
      letGo()
      drag = null
      flight = null
      pinch = {
        from: spread(),
        zoom: (s.gaze ?? s).zoom,
        at: [...fingers.values()],
        still: [...fingers.values()].map((p) => ({ ...p })),
      }
      hold(canvas, e)
      return
    }
  }
  // While the mouse looks around it cannot be captured, and there is nothing under it to press.
  if (!e.isPrimary || drag || document.pointerLockElement) return
  // The other buttons of the mouse turn and tilt the view, whatever is in hand.
  if (e.button !== 0) {
    if (front) return
    flight = null
    hold(canvas, e)
    const { pitch, yaw } = s.gaze ?? s
    drag = {
      x: e.clientX,
      y: e.clientY,
      pitch,
      yaw,
      tilt: leaning(),
      thing: null,
      turning: true,
      moved: true,
    }
    return
  }
  flight = null
  hold(canvas, e)
  drag = {
    anchor: s.aerial ? ground(s, screenNow(), e.clientX, e.clientY) : null,
    x: e.clientX,
    y: e.clientY,
    thing: thingAt(e),
    building: (s.design || !!hanging()) && builder.start(e),
    item: grab(e),
    pitch: (s.gaze ?? s).pitch,
    yaw: (s.gaze ?? s).yaw,
    tilt: leaning(),
    moved: false,
  }
  walkingTo = null
  if (selection?.area === 'each' && !s.cut && !s.walk) {
    const stroke = { h: asPlan(own()), x: e.clientX, y: e.clientY }
    if (cover(e, stroke)) drag.stroke = stroke
  }
}
// The browser refuses this while the mouse is on its way into looking around.
function hold(el, e) {
  try {
    el.setPointerCapture(e.pointerId)
  } catch {}
}
canvas.onpointermove = (e) => {
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pinch) {
    // On the map both fingers are looked at together, once for every picture.
    if (s.aerial) return
    const at = [...fingers.values()]
    ;(s.gaze ?? s).zoom = Math.min(2.3, Math.max(0.68, (pinch.zoom * spread()) / pinch.from))
    // Two fingers turn the house as well.
    if (!s.walk && !s.gaze) {
      s.yaw += twoFingers(pinch.at, at).turn
      // The fingers are told apart by the browser, so wait until both have moved the same way.
      const both = twoFingers(pinch.still, at)
      const apart = Math.abs(both.scale - 1) > 0.06
      if (both.together && !apart) lean(leaning(), -both.up * 0.006)
      if (both.together || apart) pinch.still = at.map((p) => ({ ...p }))
    }
    pinch.at = at
    game.draw(seen())
    return
  }
  if (!e.isPrimary) return
  if (!drag) {
    if ((s.design || hanging()) && e.pointerType !== 'touch') builder.hover(e)
    return
  }
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  if (Math.abs(dx) + Math.abs(dy) < 5 && !drag.moved) return
  drag.moved = true
  if (drag.building) return builder.move(e)
  if (drag.stroke) {
    // A quick hand leaves gaps between two events.
    const { stroke } = drag
    const n = Math.min(8, Math.ceil(Math.hypot(e.clientX - stroke.x, e.clientY - stroke.y) / 14))
    for (let k = 1; k <= n; k++)
      cover(
        {
          clientX: stroke.x + ((e.clientX - stroke.x) * k) / n,
          clientY: stroke.y + ((e.clientY - stroke.y) * k) / n,
        },
        stroke,
      )
    Object.assign(stroke, { x: e.clientX, y: e.clientY })
    return
  }
  if (drag.item) {
    const at = localPoint(e)
    if (!at) return
    const { x, z } = inReach(at.x - drag.item.x, at.z - drag.item.z),
      was = selection.x + ',' + selection.z
    if (park(x, z, { limit: 2.5 }) && was !== selection.x + ',' + selection.z) {
      s.preview = draft()
      update()
    }
    return
  }
  if (s.aerial) {
    if (drag.turning)
      steer({
        yaw: drag.yaw - dx * 0.006,
        pitch: Math.min(tilt[1], Math.max(tilt[0], drag.pitch + dy * 0.005)),
      })
    else steer({}, e.clientX, e.clientY, drag.anchor)
    return remap()
  }
  {
    const lens = s.gaze ?? s
    // Seen through the eyes, a hand going up looks up. Round a house it takes the house along.
    const eyes = !!s.gaze || (s.walk && !s.showcase)
    lens.yaw = drag.yaw - dx * 0.008
    if (!eyes && !s.walk) lean(drag.tilt, dy * 0.006)
    else
      lens.pitch = Math.min(
        1.32,
        Math.max(eyes ? -1.24 : 0.2, drag.pitch + dy * (eyes ? -0.006 : 0.006)),
      )
    game.draw(seen())
  }
}
// Whether the last press on the picture was a drag.
let swept = false
canvas.onpointerup = (e) => {
  lift(e)
  swept = !!drag?.moved
  if (!drag || !e.isPrimary) return
  const { thing, moved } = drag
  if (thing !== null && !moved) {
    builder.cancel()
    if (builder.tool === 'erase') {
      scrap(thing)
    } else choose(lookup[own().parts[thing].id], thing)
  } else if (drag.building) {
    builder.finish(e, moved)
    followPicked()
  } else if (drag.stroke) {
    const held = selection
    s.preview = null
    if (drag.stroke.changed) change(drag.stroke.h)
    selection = held
    render()
  } else if (drag.item && moved) {
    selection.moved = true
    putDown()
  } else if (!moved) tap(e)
  else if (s.aerial) remap(true)
  drag = null
}
canvas.onpointercancel = (e) => {
  lift(e)
  if (drag?.building) builder.cancel()
  letGo()
  drag = null
}
canvas.oncontextmenu = (e) => e.preventDefault()
// Without this the middle button scrolls the page.
canvas.onmousedown = (e) => e.button === 1 && e.preventDefault()
canvas.onpointerleave = () => hanging() && builder.leave()
canvas.onwheel = (e) => {
  e.preventDefault()
  if (front) return
  // A notch of a wheel, or a small stroke on a touchpad, which sends many small ones.
  const amount = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1) * (e.ctrlKey ? 5 : 1)
  const by = Math.exp(-Math.max(-240, Math.min(240, amount)) * 0.0016)
  if (s.aerial) return fly({ zoom: (flight?.zoom ?? s.zoom) * by }, e.clientX, e.clientY)
  const lens = s.gaze ?? s
  lens.zoom = Math.min(2.3, Math.max(0.68, lens.zoom * by))
  game.draw(seen())
}
const steps = ['arrowup', 'arrowleft', 'arrowdown', 'arrowright']
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('[data-do^="step"]')
  if (el) {
    hold(el, e)
    activeKeys.add(steps[Number(el.dataset.do.slice(-1))])
    walkingTo = null
  }
})
for (const event of ['pointerup', 'pointercancel'])
  document.addEventListener(event, () => steps.forEach((k) => activeKeys.delete(k)))
onblur = () => activeKeys.clear()
// The key by its place, so that WASD also work while the keyboard is set to Hangul.
const keyOf = (e) => (/^Key[A-Z]$/.test(e.code) ? e.code.slice(3) : e.key).toLowerCase()
onkeydown = (e) => {
  if (captive()) return e.key.startsWith('F') || e.preventDefault()
  if (presenting || (prepping() && lesson.stage === 1 && !dialog.open)) {
    const by = {
      ArrowRight: 1,
      ArrowDown: 1,
      PageDown: 1,
      ' ': 1,
      ArrowLeft: -1,
      ArrowUp: -1,
      PageUp: -1,
    }
    if (by[e.key]) {
      e.preventDefault()
      slide(by[e.key])
    } else if (e.key === 'Escape' && presenting) action('present', 'off')
    return
  }
  if (prepping()) return
  if (dialog.open || front || choosing || e.target.closest?.('#control input')) return
  const key = keyOf(e)
  if ((s.design || hanging()) && (key === 'delete' || key === 'backspace')) action('dropPicked')
  if (s.design && key === 'r') action('spin')
  if ((s.design || (hanging() && builder.picked)) && key === 'escape')
    return action(erasing() ? 'erase' : 'unpick')
  // Esc first gives the mouse back, which the browser keeps to itself, and then the map.
  if (key === 'escape' && teacher && s.walk && !s.aerial) return action('toMap')
  if (key === 'escape') {
    reset()
    render()
  }
  if (!s.walk && (e.ctrlKey || e.metaKey) && key === 'z') {
    e.preventDefault()
    action(e.shiftKey ? 'redo' : 'undo')
  }
  if (s.walk) {
    activeKeys.add(key)
    walkingTo = null
    if (key === 'e' && !e.repeat && !s.aerial) action('enter')
    if (key === 'm' && !e.repeat) action(teacher && !s.aerial ? 'toMap' : 'map')
    // The buttons that are out of reach while the mouse turns the view.
    const other = { f: 'letter', r: 'praise', g: 'hold' }[key]
    if (other && !e.repeat && !s.aerial)
      document.querySelector('.walkbar [data-do^="' + other + '"]:not(:disabled)')?.click()
  }
}
onkeyup = (e) => activeKeys.delete(keyOf(e))
// With a mouse the view follows the hand without pressing, as in games seen through the eyes of
// the player. Esc gives the pointer back, a click on the picture takes it again.
const strolling = () =>
  s.walk && !s.aerial && !s.showcase && !dialog.open && !front && !choosing && !captive()
const looking = () => document.pointerLockElement === canvas
async function lookAround() {
  if (!strolling() || looking() || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
  try {
    await canvas.requestPointerLock()
  } catch {
    // Browsers refuse for a moment after Esc. The next click works, and dragging always does.
  }
}
document.addEventListener('pointerlockchange', () => {
  document.body.classList.toggle('looking', looking())
  drag = null
  if (looking()) walkingTo = null
})
document.addEventListener('mousemove', (e) => {
  // Some browsers send one wild jump now and then.
  if (!looking() || Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return
  s.yaw -= e.movementX * 0.0024
  s.pitch = Math.min(1.32, Math.max(-1.24, s.pitch - e.movementY * 0.0024))
  game.draw(seen())
})
// The click that starts the walk, or one on the picture while walking.
document.addEventListener('click', (e) => {
  // A teacher keeps the pointer, and with it the buttons, until they press the picture itself.
  if (e.target === canvas ? !(teacher && swept) : !teacher && e.target.closest?.('[data-do]')) lookAround()
})
// Phones play sideways. Browsers that can hold the screen that way get a button for it; iPhones cannot.
const turn = $('#turn button')
turn.hidden = !document.fullscreenEnabled || !screen.orientation?.lock
turn.onclick = async () => {
  try {
    await document.documentElement.requestFullscreen()
    await screen.orientation.lock('landscape')
  } catch {
    turn.hidden = true
    if (document.fullscreenElement) document.exitFullscreen()
  }
}
onresize = () => {
  game.resize()
  if (s.aerial && s.fullMap) s.zoom = mapZoom()
  // The keyboard of a tablet changes the size as well, and a new field in its place would close it.
  if (!front) render()
}
let last = 0,
  // Whether houses of others have changed since the village was last drawn.
  stirred = false,
  stirAt = 0,
  listenAt = 0,
  tickAt = 0,
  refreshAt = { x: 0, z: 0 }
const loading = $('#loading')
const gauge = route.has('fps') ? createGauge(() => game.stats()) : null
function frame(now) {
  requestAnimationFrame(frame)
  step(now)
  game.present()
  gauge?.(now)
}
function step(now) {
  s.title = covered()
  loading.hidden = !!scene || s.title
  if (!scene) {
    if (now > tickAt) {
      tickAt = now + 250
      tick()
    }
    return
  }
  if (looking() && !strolling()) document.exitPointerLock()
  if (s.walk && !s.aerial && !s.showcase) {
    const swung = game.doors(
      { ...s.pos, level: s.inside === null ? 0 : s.level },
      Math.min(0.1, (now - last) / 1000),
      s.inside,
      canVisit,
    )
    if (swung) noises.play('door')
  }
  if (now > listenAt) {
    listenAt = now + 400
    noises.around({
      outdoors: s.walk && !s.aerial && s.inside === null && !front,
      night: mood === 'night',
      water: s.walk ? Math.abs(s.pos.x - riverX(s.pos.z)) : 99,
    })
  }
  // While thirty children build at once, the village is drawn anew a few times a second at most.
  if (stirred && now > stirAt) {
    stirAt = now + 200
    stirred = false
    update()
  }
  game.animate(Math.min(0.25, (now - last) / 1000), dialog.open)
  game.draw(seen())
  follow()
  point(now)
  if (now > tickAt) {
    tickAt = now + 250
    tick()
  }
  lead(now)
  if (led) tagAlong(Math.min(0.1, (now - last) / 1000))
  else if (s.aerial && !front && !dialog.open) hover(Math.min(0.05, (now - last) / 1000))
  if (choosing) placePins()
  const distance = Math.min(0.14, (now - last) * 0.004)
  last = now
  if (led || !s.walk || s.aerial || s.showcase || dialog.open || (!activeKeys.size && !walkingTo)) return
  const has = (a, b) => Number(activeKeys.has(a) || activeKeys.has(b))
  const right = has('d', 'arrowright') - has('a', 'arrowleft'),
    ahead = has('w', 'arrowup') - has('s', 'arrowdown')
  const { pos, yaw, inside } = s
  let dx = right * Math.cos(yaw) - ahead * Math.sin(yaw),
    dz = -right * Math.sin(yaw) - ahead * Math.cos(yaw)
  if (walkingTo) {
    dx = walkingTo.x - pos.x
    dz = walkingTo.z - pos.z
  }
  const len = Math.hypot(dx, dz)
  if (len < 0.16) {
    walkingTo = null
    return
  }
  const moved = advance(pos, (dx * distance) / len, (dz * distance) / len, stepTo)
  if (walkingTo && moved < 0.35) walkingTo = null
}
// Take one step, or go through the door it touches. False means something is in the way.
function stepTo(x, z) {
  const { pos, inside } = s
  if (inside !== null) {
    const { x: px, z: pz } = plots[inside]
    const X = x - px,
      Z = z - pz
    const house = s.houses[inside]
    const { plans } = house
    let nextLevel = s.level
    if (plans) {
      nextLevel = climb(plans, s.level, pos.x - px, pos.z - pz, X, Z)
      if (nextLevel === null) return false
      const plan = planAt(plans, nextLevel)
      if (blocked(plan, X, Z)) return false
      if (!onFloor(plan, X, Z)) {
        const out =
          s.level === 0 &&
          layout(plan).segments.some((w) => w.type === 'door' && w.normal && touches(w, X, Z, 0.21))
        if (out) cross(inside, x, z)
        return out
      }
    } else {
      const halfDepth = (house.depth ?? 4.5) / 2
      const doorway = Math.abs(X) < 0.6 && Z > 0
      if (Z > halfDepth && doorway) {
        cross(inside, x, z)
        return true
      }
      if (
        Math.abs(X) > (house.width ?? 6) / 2 - 0.23 ||
        (Math.abs(Z) > halfDepth - 0.17 && !doorway) ||
        house.walls.some((w) => hitWall(X, Z, w))
      )
        return false
    }
    const from = { x: pos.x - px, z: pos.z - pz }
    if (bumps(furnitureSolids(house, nextLevel), from, { x: X, z: Z })) return false
    if (nextLevel !== s.level) {
      s.level = nextLevel
      render()
    }
  } else {
    if (x < -58 || x > 58 || z < -9 || z > 121) return false
    if (intoRiver(x, z) && !intoRiver(pos.x, pos.z)) return false
    if (bumps(game.woods, pos, { x, z })) return false
    let min = Infinity,
      next = 0
    for (const [i, p] of plots.entries()) {
      const d = Math.hypot(p.x - x, p.z + 2.4 - z)
      if (d < min) {
        min = d
        next = i
      }
      if (d > 24) continue
      const X = x - p.x,
        Z = z - p.z,
        house = s.houses[i]
      const from = { x: pos.x - p.x, z: pos.z - p.z }
      if (house) {
        const ground = house.plans?.[0]
        let wall,
          door,
          over = false
        if (ground) {
          over = onFloor(ground, X, Z)
          wall = blocked(ground, X, Z)
          door = layout(ground).segments.some(
            (w) => w.type === 'door' && w.normal && touches(w, X, Z, 0.2),
          )
        } else {
          wall =
            Math.abs(X) < (house.width ?? 6) / 2 + 0.2 && Math.abs(Z) < (house.depth ?? 4.5) / 2 + 0.34
          door = wall && Math.abs(X) < 0.6 && Z > 0
          over = door && Z < (house.depth ?? 4.5) / 2 - 0.02
          if (door && canVisit(i)) wall = false
        }
        if (wall || ((door || over) && !canVisit(i))) return false
        if (over) {
          if (!door) return false
          cross(i, x, z)
          return true
        }
        if (bumps(furnitureSolids(house), from, { x: X, z: Z })) return false
      }
      if (bumps(game.solids(i), from, { x: X, z: Z })) return false
    }
    if (next !== near) {
      near = next
      render()
    }
  }
  s.pos = { x, z }
  if (Math.hypot(refreshAt.x - x, refreshAt.z - z) > 1.5) {
    refreshAt = s.pos
    game.refresh(seen())
  }
  game.draw(seen())
  return true
}
function send(data) {
  if (socket?.readyState === 1) socket.send(JSON.stringify(data))
}
// Each child on a shared device has their own key and unsaved house, stored by nickname.
const seat = (kind, roomCode, name) => kind + ':' + roomCode + (name ? ':' + name : '')
// Older versions kept one key per room, whoever was playing.
function claimOldSeat(roomCode, name) {
  for (const kind of ['key', 'pending']) {
    const old = read(seat(kind, roomCode), null)
    if (old && !read(seat(kind, roomCode, name), null)) store(seat(kind, roomCode, name), old)
    forget(seat(kind, roomCode))
  }
}
function enterRoom(roomCode, name, newPin) {
  const last = read('room', null)
  const from =
    last?.code === roomCode && !last.teacher ? last.name : read(seat('key', roomCode), null) ? '' : null
  if (from === null || from === name || read(seat('key', roomCode, name), null))
    return connect(roomCode, name, { newPin })
  joining = { roomCode, name, from, newPin }
  modal(
    '누구의 집인가요?',
    '<p>이 기기에는 ' +
      (from ? '‘' + safe(from) + '’의 집' : '이 마을에서 쓰던 집') +
      '이 있어요.</p>' +
      button('newcomer', Users, '나는 다른 친구예요', '나는 다른 친구예요', 'primary wide') +
      '<br><br>' +
      button(
        'rename',
        House,
        from ? '내 별명만 바꿀래요' : '그 집을 이어서 지을래요',
        '이어서 짓기',
        'soft wide',
      ),
  )
}
// Who is signed in, and the villages in their account. Undefined until we have asked.
let account
async function whoAmI() {
  try {
    const res = await fetch('/me')
    account = res.ok ? await res.json() : { user: null }
  } catch {
    account = { user: null }
  }
  return account
}
async function deskForm(message) {
  lobby.teacherForm(message, account)
  await whoAmI()
  const picked = $('#openForm :checked')?.value
  if (picked && dialog.open) lobby.teacherForm(message, account, picked)
}
async function roomsForm() {
  lobby.roomsForm(account)
  await whoAmI()
  if (dialog.open && $('#rooms')) lobby.roomsForm(account)
}
// Wherever the account shows, after it or its villages changed.
function refreshForms() {
  if (dialog.open && $('#openForm')) deskForm()
  if (dialog.open && $('#rooms')) roomsForm()
  if ($('.start')) {
    $('.start').innerHTML = lobby.doors(account)
    $('.who').innerHTML = lobby.who(account)
  }
}
async function enterAccount() {
  if (!canSignIn()) {
    location.href = site + location.pathname + '?desk=1'
    return false
  }
  if (!(await signIn(document.documentElement.lang))) return false
  return !!(await whoAmI()).user
}
// Nothing of the account stays behind on a shared computer.
function signOut() {
  lobby.forgetRooms((account?.rooms ?? []).map((r) => r.code))
  if (read('room', null)?.teacher) store('room', null)
  const form = document.createElement('form')
  form.method = 'post'
  form.action = signOutAt
  form.innerHTML = '<input name="return">'
  form.firstChild.value = location.origin + location.pathname
  document.body.append(form)
  form.submit()
}
const post = async (path, data) => {
  const res = await fetch(path, { method: 'POST', body: JSON.stringify(data) })
  return (await res.json()).result
}
async function keepVillage(roomCode) {
  if (!account) await whoAmI()
  if (!account.user && !(await enterAccount())) return
  const key = roomCode === code ? teacher : lobby.myRooms().find((r) => r.code === roomCode)?.key
  const result = await post('/keep', { code: roomCode, key }).catch(() => null)
  toast(
    {
      kept: '내 계정에 저장했어요. 이제 지워지지 않아요',
      taken: '다른 선생님 계정에 저장된 마을이에요',
      missing: '지워진 마을이에요',
    }[result] ?? '저장하지 못했어요. 잠시 뒤에 다시 해 주세요',
  )
  if (result === 'missing') lobby.forgetRooms([roomCode])
  if (result === 'kept' && roomCode === code) {
    holding = { owned: true, expires: false }
    if (inviting()) lobby.classroom(deskNow())
  }
  refreshForms()
}
// From the list, which stays open for the next one.
async function dropListed(gone) {
  const { key } = [...(account?.rooms ?? []), ...lobby.myRooms()].find((r) => r.code === gone) ?? {}
  const result = await post('/drop', { code: gone, key }).catch(() => null)
  if (result === 'dropped' || result === 'missing') {
    lobby.forgetRooms([gone])
    if (read('room', null)?.code === gone) store('room', null)
    if (account?.rooms) account.rooms = account.rooms.filter((r) => r.code !== gone)
    toast('마을을 지웠어요')
  } else toast('지우지 못했어요. 잠시 뒤에 다시 해 주세요')
  await roomsForm()
  refreshForms()
}
async function dropVillage() {
  const gone = code
  const result = await post('/drop', { code: gone, key: teacher }).catch(() => null)
  if (result !== 'dropped') return toast('지우지 못했어요. 잠시 뒤에 다시 해 주세요')
  lobby.forgetRooms([gone])
  store('room', null)
  dialog.close()
  showFront()
  toast('마을을 지웠어요')
}
let holding = { owned: false, expires: false }
const deskNow = () => ({
  ...desk,
  ...holding,
  code,
  link: location.origin + location.pathname + '?room=' + code,
  list: members,
})
// When the admin has locked this tool, the account server draws the notice.
function showToolLock(lock) {
  const script = document.createElement('script')
  script.src = 'https://auth.chubbyedu.com/lock.js'
  script.onload = () => window.chubbyLock?.(lock)
  document.head.append(script)
}
async function openVillage(mode) {
  try {
    const res = await fetch('/new?mode=' + mode + '&lang=' + (english ? 'en' : 'ko'), { method: 'POST' })
    const made = await res.json().catch(() => ({}))
    if (made.lock) return showToolLock(made.lock)
    if (!res.ok) throw Error()
    lobby.rememberRoom(made.code, made.key)
    connect(made.code, '', { teacherKey: made.key })
  } catch {
    deskForm('마을을 열지 못했어요. 인터넷을 확인하고 다시 눌러 주세요')
  }
}
function manage(roomCode) {
  const room = [...lobby.myRooms(), ...(account?.rooms ?? [])].find((r) => r.code === roomCode)
  if (room) connect(roomCode, '', { teacherKey: room.key })
  else lobby.keyForm(roomCode)
}
function disconnect() {
  lesson = null
  letters = []
  posted = new Map()
  const old = socket
  socket = null
  online = false
  if (!old) return
  old.onclose = null
  old.close()
}
function showFront() {
  disconnect()
  names = {}
  history = []
  future = []
  code = nickname = teacher = ''
  host = false
  choosing = null
  saveStatus = '저장됨'
  s.mine = home
  joining = null
  presenting = false
  led = deck = lesson = null
  pictures.clear()
  houses.clear()
  saver.start(null)
  unpacking.clear()
  s.houses = saves()
  s.gifts = {}
  leaveDesign()
  front = true
  lobby.go('title')
  overview()
  // Whoever comes in by a QR code goes past this page at once and is not asked about an account.
  queueMicrotask(() => $('.start') && whoAmI().then(() => $('.start') && refreshForms()))
}
// Fill the village with what the room sent. A plot without an owner is an empty lot.
function settle(data) {
  if (data.lesson) takeLesson(data.lesson)
  if (lesson?.hold !== 'follow') led = null
  if ('deck' in data) deck = data.deck
  letters = data.letters ?? []
  posted = new Map(data.posted)
  names = {}
  s.houses = plots.map(() => null)
  s.gifts = {}
  praises.clear()
  for (const p of data.praises ?? []) stick(...p)
  light = !!data.light
  houses.restart()
  unpacking.clear()
  for (const p of data.plots) {
    names[p.id] = p.name
    // What the saver has is what the village has, or the house would have come along.
    s.houses[p.id] = p.id === data.id ? (p.house ?? saver.last.house) : borrow(p)
    s.gifts[p.id] = p.gift
  }
  houses.ask()
}
function takeLesson(next) {
  const before = lesson
  skew = next.now - Date.now()
  lesson = next
  const left = remaining(lesson, skew)
  // Opening a page late must not ring for time that ran out before.
  if (!before || before.ends !== lesson.ends) warned = left > 60000 ? null : left > 0 ? 1 : 0
  return before
}
// Counts down on the screen, with a word when a minute is left and when time is up.
function tick() {
  const left = remaining(lesson, skew)
  if (left === null) return
  for (const el of document.querySelectorAll('[data-clock]')) {
    const text = clockText(left)
    if (el.textContent !== text) el.textContent = text
    el.classList.toggle('late', left <= 60000)
  }
  if (lesson.ends === null) return
  if (left <= 60000 && warned === null) {
    warned = 1
    noises.play('praise')
    toast('1분 남았어요!')
  }
  if (left <= 0 && warned === 1) {
    warned = 0
    noises.play('unwrap')
    toast('시간이 다 됐어요! 선생님을 봐 주세요')
  }
}
const unread = () => {
  const seen = read(seat('mail', code, nickname), 0)
  return letters.filter((l) => l.house === s.mine && l.id > seen).length
}
const written = () => letters.filter((l) => l.writer === s.mine).length
const canWrite = (i) =>
  !!code && !!names[i] && (!!teacher || (!!lesson?.quota && i !== s.mine && !s.gifts[i]))
// The finished house with the emptiest mailbox, so that nobody is left without a letter.
const emptiest = () =>
  plots
    .map((_, i) => i)
    .filter(canWrite)
    .sort((a, b) => (posted.get(a) ?? 0) - (posted.get(b) ?? 0))[0]
function openMail() {
  if (teacher) return klass.allLetters(letters, Object.keys(names).map(Number), lesson?.quota ?? 0)
  klass.mailbox(letters, s.mine, lesson?.quota ?? 0, !homebound())
  store(seat('mail', code, nickname), Math.max(0, ...letters.map((l) => l.id)))
}
// The window with the code. Once closed it stays closed, whoever else comes in.
const inviting = () => dialog.open && !!$('.invite')
let deskTimer
// Joins and saves both arrive as updates, so gather them before asking for the list again.
function refreshDesk() {
  if (!teacher || deskTimer) return
  deskTimer = setTimeout(
    () => {
      deskTimer = null
      if (teacher) send({ type: 'members' })
    },
    inviting() || prepping() ? 800 : 2500,
  )
}
// from: take over the seat this device holds under another nickname. recover: a code typed by the child.
// pin: what opens the house of that name. newPin: the one a new child has chosen.
function connect(roomCode, name, { from, recover, teacherKey, pin, newPin } = {}) {
  disconnect()
  const token =
    !teacherKey &&
    read(
      seat('key', roomCode, from ?? name),
      Array.from(crypto.getRandomValues(new Uint8Array(18)), (n) =>
        n.toString(16).padStart(2, '0'),
      ).join(''),
    )
  if (token && from === undefined) store(seat('key', roomCode, name), token)
  const ws = new WebSocket(
    (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/room/' + roomCode,
  )
  socket = ws
  const kept = code === roomCode && nickname === name ? saver.last?.v : undefined
  ws.onopen = () =>
    send({
      ...(teacherKey ? { teacher: teacherKey } : { name, token, recover, pin, newPin, own: kept }),
      light: true,
    })
  heardAt = Date.now()
  triedAt = 0
  ws.onmessage = (e) => {
    if (socket !== ws) return
    heardAt = Date.now()
    if (e.data === 'pong') return
    const data = JSON.parse(e.data)
    const { id, type } = data
    if (teacher) queueMicrotask(drawControl)
    if (type === 'ready' && data.teacher) {
      const again = teacher && code === roomCode
      // The screens were given back when the line broke.
      const hold = again && lesson?.hold
      code = roomCode
      teacher = teacherKey
      online = true
      tries = 0
      front = false
      holding = { owned: data.owned, expires: data.expires }
      lobby.rememberRoom(code, teacher)
      store('room', { code, teacher: true })
      settle(data)
      if (again) {
        if (hold && !lesson.hold) send({ type: 'lesson', hold })
        if (s.inside !== null && !canVisit(s.inside)) visit(s.inside)
        else render()
        return
      }
      presenting = false
      perch = null
      overview(true)
      // The code is needed as long as nobody is there. Later the map and its console come first.
      members = []
      if (!data.plots.length && !prepping()) action('members')
      else send({ type: 'members' })
    } else if (type === 'ready') {
      const typed = name
      name = data.name ?? name
      // After a dropped connection, carry on where the child was instead of starting over.
      const again = code === roomCode && nickname === name && s.mine === id
      code = roomCode
      nickname = name
      s.mine = id
      online = true
      tries = 0
      front = false
      choosing = null
      host = data.host
      store(seat('key', code, name), data.token)
      const unsaved = read(seat('pending', code, from ?? typed), null)
      if (from !== undefined) for (const kind of ['key', 'pending']) forget(seat(kind, code, from))
      from = recover = pin = newPin = undefined
      store('room', { code, name })
      settle(data)
      saver.start(s.houses[id])
      saveStatus = '저장됨'
      if (unsaved) s.houses[id] = keepInYard(unsaved)
      if (unsaved) sync()
      tidyUp()
      if (again) {
        if (homebound() && s.walk && !s.showcase) changeMode(false)
        else if (s.inside !== null && !canVisit(s.inside)) visit(s.inside)
        else render()
        return
      }
      history = []
      future = []
      changeMode(false)
      toast(code + ' 마을에 입장했어요')
      greet = !!data.fresh
      pinless = data.pinned === false
      drawBoard()
    } else if (type === 'choose') {
      settle(data)
      if (data.lost) toast('방금 다른 친구가 고른 필지예요. 다시 골라 주세요')
      const started = choosing
      choosing = { roomCode, name, token, newPin, spot: null }
      front = false
      dialog.close()
      if (started) render()
      else overview(true)
    } else if (type === 'members') {
      // Drawing the same list again would swallow a press that is under way.
      const same =
        JSON.stringify([members, desk]) ===
        JSON.stringify([data.list, { mode: data.mode, locked: data.locked }])
      members = data.list
      desk = { mode: data.mode, locked: data.locked }
      if (same && inviting()) return
      if (!deskAsked && !inviting()) return
      deskAsked = false
      if (host) lobby.memberList(members, s.mine)
      else lobby.classroom(deskNow())
    } else if (type === 'lesson') {
      const before = takeLesson(data.lesson)
      const { stage, hold, goal } = lesson
      if (hold !== 'follow' && led) {
        // Free again where the tour has led.
        led = null
        if (stage === 3 && s.aerial) overview(true)
        else if (stage === 3) visit(near)
      }
      // The map comes into view as the class begins to build.
      if (teacher && before?.stage < 2 && stage > 1) overview(true)
      if (homebound() && s.walk && !s.showcase) changeMode(false)
      if (!teacher && !front && !choosing) {
        if (stage !== before?.stage) {
          const word = {
            2: goal ? '집 짓기 시작! ' + goal : '집 짓기 시작! 설계한 대로 지어 봐요',
            3: '구경 시간! 친구들 집을 구경해 보세요',
          }[stage]
          if (word) toast(word)
        } else if (lesson.ends && !before?.ends && before?.left === null)
          toast('시작! ' + (goal ? goal + ' · ' : '') + clockText(remaining(lesson, skew)))
        else if (lesson.quota > (before?.quota ?? 0))
          toast('친구들 집에 후기와 편지를 ' + lesson.quota + '통 남겨 보세요')
      }
      drawBoard()
      if (!s.design && !drag) render()
      else if ($('#brand')) {
        const fresh = document.createElement('template')
        fresh.innerHTML = markup()
        for (const part of ['#brand', '.modes'])
          $(part)?.replaceWith(fresh.content.querySelector(part) ?? '')
      }
    } else if (type === 'deck') {
      deck = data.deck
      drawBoard()
    } else if (type === 'picture') {
      pictures.set(id, data.data)
      if (script && dialog.className === 'slides') drawSlides()
      drawBoard()
    } else if (type === 'view') {
      if (captive() === 'follow') goAlong(data.view)
    } else if (type === 'village') {
      // The boxes open for everyone at once, or close again.
      const opened = []
      for (const p of data.plots) {
        if (p.id === s.mine) continue
        const house = borrow(p)
        // A box stays closed until the house for it is there.
        const late = !p.gift && !house && !!p.v && s.gifts[p.id]
        if (s.gifts[p.id] && !p.gift && !late) opened.push(p.id)
        unpacking[late ? 'add' : 'delete'](p.id)
        names[p.id] = p.name
        s.houses[p.id] = house
        s.gifts[p.id] = p.gift || late
        if (!p.v) houses.unwant(p.id)
      }
      houses.ask()
      if (choosing) return render()
      if (homebound()) return s.walk ? changeMode(false) : render()
      leaveDesign()
      overview(true)
      if (opened.length || unpacking.size) noises.play('unwrap')
      opened.forEach((i, n) => setTimeout(() => !front && game.unwrap(i, 10), 250 + n * 130))
    } else if (type === 'houses') {
      const before = markup()
      houses.receive(data.list)
      showChange(before)
    } else if (type === 'letters' || type === 'mail') {
      const had = unread()
      if (type === 'mail') {
        posted.set(data.house, data.n)
        if (data.letter) data.letters = [...letters, data.letter]
        if (data.gone) data.letters = letters.filter((l) => l.id !== data.gone)
      } else posted = new Map(data.posted)
      if (data.letters) letters = data.letters
      if (!teacher && unread() > had) {
        noises.play('praise')
        toast('우체통에 새 글이 왔어요!')
      }
      if (dialog.open && $('.letters')) openMail()
      if (data.letters && !drag && !s.preview) render()
    } else if (type === 'unsent') {
      toast(
        {
          quota: '정해진 수만큼 다 썼어요',
          gift: '아직 짓고 있는 집이에요. 완성되면 남길 수 있어요',
          gone: '주인이 없는 집이에요',
        }[data.why] ?? '내용을 써 주세요',
      )
    } else if (type === 'praise') {
      stick(id, data.by, data.kind)
      if (data.kind !== null) game.cheer(id)
      if (id === me() && data.kind !== null) {
        noises.play('praise')
        toast(visitor(data.by) + ': ' + compliments[data.kind][1])
      }
      if (dialog.open && dialog.className === 'praises') praiseCard(Number(dialog.dataset.house))
      render()
    } else if (type === 'left') {
      refreshDesk()
    } else if (type === 'update' || type === 'cleared') {
      const before = markup()
      // A teacher's list says who is there and who is done, not what the houses look like.
      const listed = type === 'cleared' || !data.patch || s.gifts[id] !== data.gift
      if (type === 'update') {
        names[id] = data.name
        s.gifts[id] = data.gift
        // Our own house comes back only to say that the box was opened or closed.
        if (id !== s.mine || teacher || choosing) {
          if (!data.v) houses.unwant(id)
          s.houses[id] = data.v ? houses.change(id, data) : (data.house ?? null)
          if (data.opened && !s.houses[id]) {
            unpacking.add(id)
            s.gifts[id] = true
          }
          houses.ask()
        }
        if (data.opened) {
          if (!unpacking.has(id)) game.unwrap(id)
          noises.play('unwrap')
          if (id === s.mine && !teacher && !choosing) showcase(id)
          else toast(data.name + '의 집이 완성됐어요!')
        }
      } else {
        delete names[id]
        praises.delete(id)
        for (const given of praises.values()) given.delete(id)
        houses.drop(id)
        unpacking.delete(id)
        s.houses[id] = null
        s.gifts[id] = false
      }
      if (choosing?.spot === id) {
        choosing.spot = null
        toast('방금 다른 친구가 고른 필지예요')
      }
      if (listed) refreshDesk()
      showChange(before)
    } else if (type === 'saved' || type === 'rejected' || type === 'whole') {
      const done = light ? saver.answer(type, data.seq, own()) : data.seq === seq && type
      if (!done) return
      if (done === 'saved') allSaved()
      else {
        saveStatus = '저장 안 됨'
        toast('집을 저장하지 못했어요. 방금 바꾼 것을 되돌려 보세요')
      }
      if ($('#status')) $('#status').textContent = saveStatus
    }
  }
  ws.onclose = (e) => {
    if (socket !== ws) return
    online = false
    if (e.code >= 4000) return refused(e.code, roomCode, name, { from, teacherKey, pin, newPin })
    saveStatus = '다시 연결 중'
    if (front) toast('마을에 연결하고 있어요')
    render()
    // At once the first time, then less and less often, and never the whole class together.
    const pause = Math.min(8000, 400 * 2 ** tries++) * (0.7 + 0.6 * Math.random())
    redial = () => socket === ws && connect(roomCode, name, { from, recover, teacherKey, pin, newPin })
    setTimeout(redial, pause)
  }
}
// A line can be dead without the browser noticing, so ask when nothing was heard for a while.
let heardAt = 0,
  triedAt = 0,
  tries = 0,
  redial = null
const patience = 15000
setInterval(() => {
  if (!online || !light || socket?.readyState !== 1) return
  const now = Date.now()
  // Something big is still on its way out.
  if (socket.bufferedAmount > 0 && now - heardAt < 60000) return
  if (triedAt > heardAt) {
    if (now - triedAt > patience) {
      const dead = socket
      const lost = dead.onclose
      dead.onclose = null
      dead.close()
      lost({ code: 1006 })
    }
  } else if (now - heardAt > 8000) {
    triedAt = now
    socket.send('ping')
  }
}, 2000)
addEventListener('online', () => !online && redial?.())
// The house of someone else changed, came or went.
function showChange(before) {
  const upstairs = s.houses[s.inside]?.plans ?? []
  if (s.inside !== null && (!canVisit(s.inside) || (s.level && !planAt(upstairs, s.level).edges.length)))
    visit(s.inside)
  // Replacing the buttons mid-press would swallow the tap, so leave them unless they changed.
  else if (markup() !== before) render()
  else stirred = true
}
function refused(reason, roomCode, name, { from, teacherKey, pin, newPin }) {
  if (code || choosing) showFront()
  socket = null
  if (!front && reason !== 4003) showFront()
  // Back to the step that can put it right.
  const again = (message, step = 'who') =>
    step === 'who' ? toWho(roomCode, message) : toStep(step, { code: '', name, message })
  lobby.at().busy = false
  if (reason === 4008 && teacherKey) lobby.forgetRooms([roomCode])
  const wrong =
    reason === 4007
      ? '코드를 너무 많이 틀렸어요. 1분 뒤에 다시 해 주세요.'
      : '코드가 달라요. 다시 확인해 주세요.'
  if (reason === 4001) again('마을에 빈 땅이 없어요. 선생님에게 말해 주세요.', 'code')
  else if (reason === 4002)
    again(
      newPin || from !== undefined
        ? takenName
        : '내 이름을 누르고 비밀번호를 넣어 주세요.',
    )
  else if (reason === 4003) toast('다른 기기에서 내 집을 열었어요')
  else if (reason === 4005) {
    forget('room')
    forget(seat('key', roomCode, name))
    again('선생님이 내보냈어요. 다시 들어오면 새 땅을 받아요.')
  } else if (pin && (reason === 4006 || reason === 4007))
    toStep('pin', {
      code: roomCode,
      name,
      pin: '',
      message: reason === 4007 ? wrong : '비밀번호가 달라요. 다시 눌러 보세요.',
    })
  else if (reason === 4006 || reason === 4007)
    teacherKey ? lobby.keyForm(roomCode, wrong) : recoverForm(roomCode, name, wrong)
  else if (reason === 4008) {
    forget('room')
    again('그런 마을이 없어요. 방 코드를 확인하세요.', 'code')
  } else if (reason === 4009) again('선생님이 새 학생 입장을 막아 두었어요.', 'code')
  else toast('입장하지 못했어요. 다시 해 주세요')
}
function placePins() {
  for (const pin of document.querySelectorAll('[data-pin]')) {
    const at = game.project(+pin.dataset.pin, 0, 1.4, 0)
    pin.style.left = at.x + 'px'
    pin.style.top = at.y + 'px'
  }
}
if (demo && route.get('view') === 'inside') s.cut = true
if (planDemo && route.get('view') === 'upper') {
  s.cut = true
  s.level = 1
}
if (demo && route.get('view') === 'exterior') showcase(home)
else if (exteriorDemo && !route.has('view')) browse(5)
else if (demo && route.get('view') === 'village') overview()
else if (demo && route.get('view') === 'map') overview(true)
else if (demo && route.get('view') === 'walk') visit(home)
else if (demo && route.get('view') === 'visit') {
  near = home
  s.walk = true
  enter()
} else if (demo) render()
if (planDemo && route.get('view') === 'design') action('design')
// Puts the own house in order once the shapes of all things are known.
function tidyUp() {
  if (!fit || teacher || choosing || !own()) return
  const mended = mend(own())
  if (mended === own()) return
  s.houses[s.mine] = mended
  sync()
}
if (!demo)
  buildWorld().then(
    () => {
      if (!code) s.houses = s.houses.map((h) => h && mend(h))
      else tidyUp()
      // What someone is typing on the first page stays as it is.
      if (!front) render()
    },
    () => loading.classList.add('failed'),
  )
requestAnimationFrame(frame)
const previous = read('room', null)
if (previous && !previous.teacher) claimOldSeat(previous.code, previous.name)
if (!demo) {
  showFront()
  const invited = route.get('room')?.toUpperCase()
  if (invited) toWho(invited)
  if (route.has('desk')) {
    window.history.replaceState(null, '', location.pathname)
    deskForm()
  }
}
// For trying things out by script. Left out of the published site.
if (import.meta.env.DEV)
  window.__test = {
    pick: (x, y) => document.elementFromPoint(x, y) === canvas && game.pickObject(x, y, s.mine),
    own,
    fit,
    s,
    spot: (x, y, z) => game.project(s.mine, x, y, z),
    selected: () => selection,
    online: () => online,
    act: action,
    // Puts `n` more pots into the yard.
    edit(n) {
      const h = structuredClone(own())
      for (let i = 0; i < n; i++) h.parts.push(part('garden3', -4.5 + (h.parts.length % 13) * 0.7, 4.4))
      s.houses[s.mine] = h
      sync()
      render()
    },
    quiet(on, was = (window.__was ??= { refresh: game.refresh, draw: game.draw })) {
      Object.assign(game, on ? { refresh() {}, draw() {} } : was)
      if (!on) game.refresh(seen())
    },
  }
