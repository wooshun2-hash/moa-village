import { createBuilder, hints } from './builder.js'
import { createLobby } from './lobby.js'
import { advance, bumps } from './walk.js'
import { fit, furnitureSolids } from './solids.js'
import { sections, tabs } from './shelves.js'
import { createSound } from './sound.js'
import { clockText, createLesson, remaining } from './lesson.js'
import { bridgeHeight, clearOfStreets, intoRiver, riverX } from './streets.js'
import {
  stairRoute,
  stairPosition,
  storey,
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
  paintRoom,
  roomsOf,
} from './plan.js'
import { demoHouses, modern, vacant } from './demo.js'
import './style.css'
import {
  createElement,
  Hammer,
  Footprints,
  ChevronDown,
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
  Scan,
  House,
  Armchair,
  Trees,
  Lamp,
  Heart,
  Search,
  ChevronLeft,
  ChevronRight,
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
  Hand,
  Square,
  PanelsTopLeft,
  ArrowUpRight,
  Copy,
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
  Timer,
  Grid2X2,
} from 'lucide'
import { styles, lookup, items, starter, plots, colors, part, home } from './catalog.js'
import { world } from './world.js'
import { keepInYard, reach } from './yard.js'
const $ = (selector) => document.querySelector(selector)
const canvas = $('#game'),
  dialog = $('dialog')
const game = world(canvas)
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
const demo = route.has('demo')
const exteriorDemo = route.get('demo') === 'exterior'
const planDemo = exteriorDemo || route.get('demo') === 'plan'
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
const mend = (h) => fit.tidy(h, true).house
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
  zoom: 1,
  preview: null,
  houses: saves(),
  pos: { x: 0, z: 0 },
}
const own = () => s.houses[s.mine]
let names = {},
  code = '',
  nickname = '',
  recovery = '',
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
  seq = 0
let history = [],
  future = [],
  saved = read('favorites', []),
  sound = read('sound', true),
  mood = read('mood', 'day'),
  effects = read('effects', 'auto')
let pages = 1,
  tab = 1,
  page = 0,
  style = -1,
  // The open shelf of each tab.
  shelf = {},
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
const icons = [Heart, House, Armchair, Trees, Lamp, HousePlus]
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
  toastTimer = setTimeout(() => ($('#toast').className = ''), 2400)
}
const noises = createSound(() => sound)
game.setMood(mood)
game.setEffects(effects)
const lobby = createLobby({ button, modal, safe, read, store })
const builder = createBuilder({ game, s, own, change, render, toast })
const klass = createLesson({ button, modal, safe, nameOf: (id) => names[id] ?? '친구' })
const buildTools = [
  ['pick', Hand, '옮기기'],
  ['room', Square, '방 그리기'],
  ['wall', BrickWall, '벽 세우기'],
  ['doors', DoorOpen, '문'],
  ['windows', PanelsTopLeft, '창문'],
  ['stair', ArrowUpRight, '계단'],
  ['erase', Eraser, '지우개'],
]
// Light up the thing being placed, with a label over it that says what to do.
const tag = document.createElement('div')
tag.id = 'tag'
tag.innerHTML = '<b>끌어서 옮겨요</b>'
document.body.append(tag)
let held = null
function spot() {
  const on = !front && !s.walk && !s.design && s.preview && selection?.item.room >= 0
  held = null
  if (on) {
    const { item, x, z, r, index } = selection
    const size = fit.size(item.id, r)
    const p = s.preview.parts[index ?? s.preview.parts.length - 1]
    const floor = fit.indoors(own(), p) ? 0.13 + (p.level ?? 0) * storey : 0.05
    const lift = fit.rest(s.preview, p).y
    held = {
      x: x + (size.x0 + size.x1) / 2,
      z: z + (size.z0 + size.z1) / 2,
      w: size.x1 - size.x0,
      d: size.z1 - size.z0,
      y: floor + (lift < 1.5 ? lift : 0),
      top: floor + lift + size.y1,
    }
  }
  game.spotlight(s.mine, held)
  tag.className = held ? 'show' : ''
}
function follow() {
  if (!held) return
  const at = game.project(s.mine, held.x, held.top + 0.25, held.z)
  tag.style.transform = 'translate(-50%,-100%) translate(' + at.x + 'px,' + at.y + 'px)'
}
// A ceiling is chosen while looking up at it from inside the room. From above it would pass for
// a roof. The eye used for that is apart from the one that goes round the house.
const ceilings = sections[1].findIndex(([name]) => name === '천장')
function lookUp() {
  const on =
    !front &&
    !s.walk &&
    !s.design &&
    !s.aerial &&
    !tool &&
    !fixture &&
    !!own()?.plans &&
    layout(own().plans[s.level]).cells.size > 0 &&
    (selection?.item.type === 'ceiling' || (!selection && !query && tab === 1 && shelf[1] === ceilings))
  if (!on) s.gaze = null
  else if (s.gaze?.level !== s.level) {
    const at = vantage(own().plans[s.level], roomNow())
    const { x, z } = plots[s.mine]
    s.gaze = { level: s.level, pos: { x: x + at.x, z: z + at.z }, yaw: at.yaw, pitch: 0.3, zoom: 0.85 }
  }
}
const seen = () => (s.gaze ? { ...s, ...s.gaze, walk: true, inside: s.mine } : s)
function update() {
  if (s.design) return builder.refresh()
  s.title = front
  spot()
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
  if (online) send({ type: 'save', house: own(), seq: ++seq })
}
// Things left without a spot by a new wall go away only when `clear` is set.
function change(made, clear = false) {
  const { house: h, lost } = fit.tidy(made, !clear)
  if (h.parts.length > 200 || h.walls.length > 50)
    return toast('가구와 소품은 200개, 칸막이는 50개까지 놓을 수 있어요')
  history.push(own())
  if (history.length > 60) history.shift()
  future = []
  s.houses[s.mine] = h
  sync()
  reset()
  render()
  feel(history.at(-1), h)
  if (guide !== null) learned(history.at(-1), h)
  if (lost) toast('자리가 없는 물건 ' + lost + '개를 치웠어요. 실행 취소로 되돌릴 수 있어요')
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
        y: (p.level ?? 0) * storey,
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
    tab = 1
    if (shelf[1] === ceilings) shelf[1] = 0
    style = -1
    query = ''
    page = 0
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
const finished = (i) => !!s.houses[i] && !isLot(s.houses[i]) && !s.gifts[i]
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
function mapZoom() {
  const aspect = innerWidth / innerHeight
  return Math.max(33, 40 / aspect) / (lying() ? Math.max(94, 124 / aspect) : Math.max(124, 108 / aspect))
}
// The village is longer than it is wide, so on a wide screen the map lies on its side.
const lying = () => innerWidth > innerHeight * 1.2
function overview(full = false) {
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
  s.pos = full ? { x: 0, z: choosing && lying() ? 31 : 47 } : { x: 0, z: 10 }
  render()
}
function showcase(i) {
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
function goToFloor(i, level) {
  const p = s.houses[i].plans[level]
  const dest = landing(p, level && s.houses[i].plans[0].stair)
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
  if (s.inside !== null) return visit(s.inside)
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
const canVisit = (i) =>
  !!s.houses[i] && !isLot(s.houses[i]) && (!!teacher || i === s.mine || s.houses[i].open)
function catalogue() {
  if (variant && selection) {
    return items.filter((a) => a.type === selection.item.type && a.kind === selection.item.kind)
  }
  const plain = (text) => text.replaceAll(' ', '')
  if (query)
    return items.filter((a) => plain((a.shelf ?? styles[a.style]) + a.name).includes(plain(query)))
  if (!tab) return items.filter((a) => saved.includes(a.id))
  const all = items.filter(
    (a) => sections[tab][shelf[tab] ?? 0][1](a) && (style < 0 || a.room < 0 || a.style === style),
  )
  if (style >= 0) return all
  // One of each kind first, then the other styles.
  const first = all.filter((a) => a.shelf || a.room < 0 || a.style === (a.kind * 3) % 8)
  return [...new Set([...first, ...all])]
}
function leaveDesign() {
  s.design = false
  builder.clear()
  builder.paint()
}
function designDock() {
  const done = button('finish', Check, '완료', '설계 끝내기', 'primary done')
  if (s.level && !layout(builder.plans[1]).cells.size)
    return (
      '<section id="dock" class="lot"><div><h2>아직 2층이 없어요</h2><p>1층과 같은 모양으로 올린 다음 고칠 수 있어요</p></div>' +
      button('copyFloor', Copy, '2층 올리기', '1층과 같은 모양으로 올리기', 'primary') +
      button('level:0', null, '1층으로', '1층으로', 'soft') +
      '</section>'
    )
  const stairs = builder.tool === 'stair' || builder.picked?.kind === 'stair'
  const names = { wall: '벽', doors: '문', windows: '창문', stair: '계단' }
  return (
    '<section id="dock" class="design">' +
    buildTools
      .map(([id, icon, name]) => button('use:' + id, icon, name, name, builder.tool === id ? 'on' : ''))
      .join('') +
    (stairs ? button('spin', RotateCw, '계단 돌리기', '계단 방향 바꾸기', 'extra') : '') +
    (builder.removable
      ? button('dropPicked', Trash2, names[builder.picked.kind] + ' 지우기', '고른 것 지우기', 'extra')
      : '') +
    done +
    '</section>'
  )
}
function lotDock() {
  return (
    '<section id="dock" class="lot"><div><h2>여기가 내 땅이에요</h2><p>바닥에 방을 그리면 벽이 세워져요. 지붕은 마음대로 골라요</p></div>' +
    button('design', HousePlus, '방 그려서 짓기', '방 그려서 짓기', 'primary') +
    button('templates', House, '시작 집 고르기', '시작 집 고르기', 'soft') +
    '</section>'
  )
}
// Floors and wallpaper go on the whole house or on one room at a time. The last way chosen stays.
let roomwise = false,
  lastRoom = null
const manyRooms = () => !!own().plans && roomsOf(own().plans[s.level]).length > 1
const lining = ['paper', 'floor', 'ceiling']
// A house whose rooms already differ goes on room by room.
const byRoom = (type) =>
  lining.includes(type) && manyRooms() && (roomwise || !!own().rooms?.some((r) => r.type === type))
// The room last pressed on this floor, or else the biggest.
function roomNow() {
  const rooms = roomsOf(own().plans[s.level])
  if (!rooms.some((r) => r.has(lastRoom))) [lastRoom] = rooms[0]
  return lastRoom
}
// Whether a part of the house, such as a roof, is the one it has now.
function installed(item) {
  if (item.room >= 0) return false
  const h = own(),
    n = item.shelf ? item.i : item.style
  if (item.type === 'roof' && h.roofless) return false
  if (byRoom(item.type)) return finishAt(h, s.level, item.type)(roomNow()).i === n
  return h[item.type] === n || (item.type === 'facade' && h.upperFacade === n)
}
// The shelf where another shape for a part of the house is found.
const homeOf = (kind) =>
  ({
    roof: [1, 0],
    wall: s.cut ? [1, 4] : [5, 0],
    windows: [1, 2],
    doors: [1, 3],
    porch: [5, 1],
    awning: [5, 2],
    ledge: [5, 3],
    lantern: [5, 4],
    rail: [5, 5],
    planter: [5, 5],
    deck: [1, 0],
  })[kind]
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
  if (kind === 'wall') return toast('벽은 방 고치기에서 지워요')
  if (kind === 'roof') return change({ ...asPlan(own()), roofless: true })
  if (kind === 'rail') return change({ ...own(), rail: 2 })
  if (kind === 'deck') return change({ ...own(), plain: true })
  if (kind === 'planter') return change({ ...own(), rail: 1 })
  if (['porch', 'lantern'].includes(kind) || all || (id === null && ['ledge', 'awning'].includes(kind)))
    return strip(kind)
  if (kind === 'ledge' || kind === 'awning')
    return change({ ...own(), off: [...(own().off ?? []), kind + ':' + level + ':' + id] })
  const h = asPlan(own())
  if (kind === 'stair') delete h.plans[0].stair
  else {
    const floor = h.plans[level || 0]
    // A house from before walls could be drawn is found by where it was tapped.
    const far = (hole) => {
      const c = coords(hole)
      return Math.hypot((c.x + (c.v ? 0 : 1)) / 2 - 5 - at.x, (c.z + (c.v ? 1 : 0)) / 2 - 4 - at.z)
    }
    id ??= [...floor[kind]].sort((a, b) => far(a) - far(b))[0]
    if (kind === 'doors' && !level && floor.doors.length < 2)
      return toast('문은 하나는 있어야 집에 들어갈 수 있어요')
    h.plans[level || 0] = opening(floor, id, null)
  }
  change(h)
}
// The card for the shape a part has now.
const current = (kind) => {
  const type = { windows: 'window', doors: 'door' }[kind] ?? kind
  if (type === 'wall' && s.cut) return
  return Object.values(lookup).find((item) => item.room < 0 && item.type === type && installed(item))
}
function fixtureBar() {
  const { kind, id } = fixture
  const drop = (label, arg = '') => button('drop' + arg, Trash2, label)
  const each = id !== null && ['ledge', 'awning'].includes(kind)
  return (
    '<div class="actionBar float">' +
    button('cancel', X, '', '닫기') +
    '<b class="what">' +
    nameOf(fixture) +
    '</b>' +
    (each
      ? drop('이것만 지우기') + drop('모두 지우기', ':all')
      : kind === 'wall'
        ? ''
        : drop('지우기')) +
    (['windows', 'doors', 'stair'].includes(kind)
      ? button('design', Move, '옮기기')
      : kind === 'wall' && s.cut
        ? button('design', HousePlus, '방 고치기')
        : '') +
    (current(kind) ? button('repaint', Palette, '색 바꾸기') : '') +
    (homeOf(kind)
      ? button('reshape', Blocks, kind === 'wall' && s.cut ? '벽지 바꾸기' : '모양 바꾸기')
      : '') +
    (!s.cut ? button('level:0', DoorOpen, '집 안 보기') : '') +
    '</div>'
  )
}
// The first cards of a shelf, for adding by hand or for having none.
function specials() {
  if (variant || query || !tab) return []
  const h = own(),
    // Ready-made houses come with their beams.
    framed = h.framed || !h.plans,
    name = sections[tab][shelf[tab] ?? 0][0]
  const card = (action, icon, label, on = false) =>
    '<button class="card plainCard' +
    (on ? ' worn' : '') +
    '" data-do="' +
    action +
    '"><span class="art">' +
    svg(icon) +
    '</span><strong>' +
    label +
    '</strong></button>'
  const none = (key, label) => {
    const builtIn = !h.plans && h[key] == null && (key === 'ledge' || key === 'lantern')
    const now = byRoom(key) ? finishAt(h, s.level, key)(roomNow()).i : h[key]
    return [card('bare:' + key, Ban, label, !(now >= 0) && !builtIn)]
  }
  return (
    {
      지붕: () => [
        card('roofless', Ban, '지붕 없음', !!h.roofless),
        ...(h.plans && h.roof === 1 && !h.roofless
          ? [
              card(
                'plain:' + (h.plain ? 0 : 1),
                h.plain ? House : Ban,
                h.plain ? '옥상 정자 놓기' : '정자 없이 평평하게',
              ),
            ]
          : []),
      ],
      벽: () => [
        card(
          'frame:' + (framed ? 0 : 1),
          framed ? Ban : Square,
          framed ? '테두리 없애기' : '테두리 넣기',
        ),
      ],
      창문: () => [
        card('design:windows', Plus, '창문 달기·떼기'),
        card(
          'panes:' + (h.bare ? 0 : 1),
          h.bare ? Grid2X2 : Square,
          h.bare ? '창살 넣기' : '창살 없애기',
        ),
      ],
      현관문: () => [card('design:doors', Plus, '문 달기·떼기')],
      벽지: () => none('paper', '벽지 없음'),
      바닥: () => none('floor', '기본 마루'),
      천장: () => none('ceiling', own().roofless ? '천장 없음' : '흰 천장'),
      '외벽 마감': () => none('facade', '마감 없음'),
      '현관 지붕': () => none('porch', '없음'),
      '창문 차양': () => none('awning', '없음'),
      '창가 화단·난간': () => none('ledge', '없음'),
      벽등: () => none('lantern', '없음'),
      '옥상 난간': () => [
        ...(h.wall === 1 ? [card('rail:0', Flower2, '난간과 화분', !h.rail)] : []),
        card(
          'rail:' + (h.wall === 1 ? 1 : 0),
          Fence,
          '난간',
          h.wall === 1 ? h.rail === 1 : h.rail !== 2,
        ),
        card('rail:2', Ban, '없음', h.rail === 2),
      ],
    }[name]?.() ?? []
  )
}
function dock() {
  if (isLot(own())) return lotDock()
  const n = innerWidth < 530 ? 4 : innerWidth < 760 ? 5 : innerWidth < 970 ? 6 : 8
  const all = [...specials(), ...catalogue()],
    count = Math.max(1, Math.ceil(all.length / n))
  pages = count
  page = Math.min(Math.max(0, page), count - 1)
  const cards = all
    .slice(page * n, page * n + n)
    .map((item) => {
      if (typeof item === 'string') return item
      const idx = item.group != null ? item.kind : lookup[item.id].index
      const label = variant && item.room >= 0 ? styles[item.style] : item.name
      const styleTag =
        !variant &&
        item.room >= 0 &&
        all.slice(page * n, page * n + n).some((a) => a.name === item.name && a.id !== item.id)
          ? '<small>' + styles[item.style] + '</small>'
          : ''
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
        '">' +
        styleTag +
        '<i class="fav' +
        (saved.includes(item.id) ? ' on' : '') +
        '" data-do="heart:' +
        item.id +
        '">' +
        svg(Heart) +
        '</i>' +
        '<span class="art ' +
        (item.shelf ? 'moreArt' : '') +
        '" style="background-position:' +
        ((idx % 16) / 15) * 100 +
        '% ' +
        (Math.floor(idx / 16) / (item.shelf ? 15 : 27)) * 100 +
        '%"></span><strong>' +
        label +
        '</strong></button>'
      )
    })
    .join('')
  const title = variant
    ? selection.item.name + ' 다른 모양'
    : query
      ? '“' + safe(query) + '” 검색 결과'
      : ''
  const nav = title
    ? button('back', ChevronLeft, '목록') + '<b>' + title + '</b>'
    : [1, 5, 2, 3, 4, 0]
        .map((i) => button('tab:' + i, icons[i], tabs[i], tabs[i], tab === i ? 'on' : ''))
        .join('')
  const chips =
    title || !tab
      ? ''
      : '<div class="chips">' +
        (tab === 1 ? button('design', HousePlus, '방 고치기', '방과 벽 고치기', 'make') : '') +
        sections[tab]
          .map(([name], i) =>
            name === '옥상 난간' && !(own().plans && layout(own().plans[1]).cells.size)
              ? ''
              : button('shelf:' + i, null, name, name, (shelf[tab] ?? 0) === i ? 'on' : ''),
          )
          .join('') +
        ([2, 3, 4].includes(tab)
          ? button(
              'filter',
              null,
              (style >= 0 ? styles[style] : '모든 스타일') + svg(ChevronDown),
              '스타일 고르기',
              'pick',
            )
          : '') +
        '</div>'
  const filter = button('search', Search, '', '검색')
  return (
    '<section id="dock"><nav><div class="tabs">' +
    nav +
    '</div><div class="filters">' +
    filter +
    '</div></nav>' +
    chips +
    '<div class="cards">' +
    (count > 1 && page ? button('prev', ChevronLeft, '', '이전 목록', 'arrow') : '') +
    (cards ||
      '<div class="none">' +
        (!tab && !query ? '물건에 있는 하트를 누르면 여기에 모여요' : '조건에 맞는 물건이 없어요') +
        '</div>') +
    (count > 1
      ? button('next', ChevronRight, '', '다음 목록 ' + (page + 1) + ' / ' + count, 'arrow')
      : '') +
    '</div></section>'
  )
}
function actions() {
  if (s.design) return ''
  if (tool)
    return (
      '<div class="actionBar float">' +
      {
        erase: '지울 물건을 눌러요',
        move: '옮길 물건을 눌러요',
      }[tool] +
      button('cancel', X, '', '닫기') +
      '</div>'
    )
  if (fixture) return fixtureBar()
  if (!selection) return ''
  const { item, c } = selection
  const swatches = colors
    .map(
      (color, j) =>
        '<button class="swatch ' +
        (color === c ? 'active' : '') +
        '" style="background:' +
        color +
        '" data-do="color:' +
        j +
        '" aria-label="색상 ' +
        (j + 1) +
        '"></button>',
    )
    .join('')
  return (
    '<div class="actionBar float' +
    (item.room < 0 || variant ? '' : ' placing') +
    '">' +
    (item.room < 0 ? '' : button('cancel', X, '', '취소')) +
    button('heart', Heart, '', '즐겨찾기에 담기', saved.includes(item.id) ? 'on' : '') +
    (item.type === 'facade' && own().plans && layout(own().plans[1]).cells.size
      ? [undefined, 0, 1]
          .map((i) =>
            button(
              'clad:' + (i ?? 'all'),
              null,
              ['집 전체', '1층만', '2층만'][i === undefined ? 0 : i + 1],
              '외벽을 바꿀 층',
              selection.area === i ? 'on' : '',
            ),
          )
          .join('')
      : '') +
    (item.room >= 0 && !item.shelf
      ? button('variants', Blocks, '다른 모양', '디자인 8종 보기', variant ? 'on' : '')
      : '') +
    (lining.includes(item.type) && manyRooms()
      ? button('span:all', null, '집 전체', '집 전체에 깔기', selection.room == null ? 'on' : '') +
        button(
          'span:room',
          null,
          s.gaze ? '이 방만' : '방 하나만',
          '방 하나만 바꾸기',
          selection.room == null ? '' : 'on',
        )
      : '') +
    (item.type === 'window' ? paintable() : '') +
    '<div class="swatches">' +
    swatches +
    '</div>' +
    (item.room < 0
      ? button('cancel', Check, '됐어요', '닫기', 'primary')
      : button('turn', RotateCw, '회전', '물건 회전') +
        (selection.index === undefined ? '' : button('scrap', Trash2, '지우기', '이 물건 지우기')) +
        button('apply', Check, '놓기', '놓기', 'primary')) +
    '</div>'
  )
}
// The parts of a window that take a colour of their own.
function paintable() {
  const h = own()
  const parts = [['window', '창틀']]
  if (!h.bare) parts.push(['bars', '창살'])
  if ([0, 5, 6].includes(h.window)) parts.push(['shutters', '덧창'])
  if (parts.length < 2) return ''
  return parts
    .map(([key, label]) =>
      button(
        'tintOf:' + key,
        null,
        label,
        label + ' 색',
        (selection.part ?? 'window') === key ? 'on' : '',
      ),
    )
    .join('')
}
function stack(...buttons) {
  return '<div class="float stack">' + buttons.join('') + '</div>'
}
function markup() {
  if (front) return lobby.front()
  const time = remaining(lesson, skew)
  const busy = (code || choosing) && lesson && (lesson.n || time !== null)
  const brand =
    '<button id="brand" class="float" title="처음 화면으로" aria-label="처음 화면으로" data-do="home"><img alt="" src="/house.png"><h1>우리 반 마을</h1><span class="group' +
    (busy ? ' busy' : '') +
    '">' +
    (busy && !teacher
      ? ''
      : '<i class="dot"></i>' +
        (code || choosing ? safe(code || choosing.roomCode) : demo ? '샘플 마을' : '혼자 짓기')) +
    (busy
      ? (lesson.n ? '<b>' + lesson.n + '차시</b>' : '') +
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
        button('lessonPlan', Timer, '수업 진행') +
        button('mail', Mail, '편지' + (letters.length ? ' ' + letters.length : ''), '우리 반 편지')
      : button('build', Hammer, '집 짓기', '집 짓기', s.walk ? '' : 'on') +
        button('walk', Footprints, '마을 산책', '마을 산책', s.walk ? 'on' : '')) +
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
    (code && !teacher && s.gifts[s.mine]
      ? button('unwrap', Gift, '완성', '집을 완성하고 친구들에게 공개하기', 'float reveal')
      : code && !teacher
        ? button('praised', Heart, String(praisesOf(s.mine).size), '받은 칭찬', 'float hearts')
        : '') +
    (code && !teacher && (lesson?.quota || letters.length)
      ? button('mail', Mail, unread() ? '<i>' + unread() + '</i>' : '', '내 우체통', 'float mail')
      : '') +
    button('sound', sound ? Volume2 : VolumeX, '', sound ? '소리 끄기' : '소리 켜기', 'float') +
    button('settings', Settings, '', '설정과 도움말', 'float') +
    '</div>'
  const right =
    '<div class="tools right">' +
    stack(button('in', Plus, '', '확대'), button('out', Minus, '', '축소')) +
    stack(button('ccw', RotateCcw, '', '왼쪽으로 회전'), button('cw', RotateCw, '', '오른쪽으로 회전')) +
    button('center', Scan, '', '시점 초기화', 'float circle') +
    '</div>'
  const floorHouse = s.walk ? s.houses[s.inside] : s.design ? builder : own()
  const lot = !s.walk && !s.design && isLot(own())
  const twoFloors = !!floorHouse?.plans && !!layout(floorHouse.plans[1]).cells.size
  const floors = floorHouse?.plans
    ? (s.walk || s.design || twoFloors ? [0, 1] : [0]).map((i) =>
        button(
          'level:' + i,
          null,
          s.walk || s.design || twoFloors ? i + 1 + '층' : '집 안',
          i + 1 + '층 보기',
          (s.walk || s.cut || s.gaze) && s.level === i ? 'on' : '',
          s.walk && !layout(floorHouse.plans[i]).cells.size,
        ),
      )
    : [button('level:0', null, '집 안', '집 안 보기', s.cut ? 'on' : '')]
  const label =
    lot || (s.walk && !floorHouse?.plans?.[1].edges.length)
      ? '<div class="hero">' + svg(MapPin) + safe(titleFor(s.walk ? near : s.mine)) + '</div>'
      : '<div class="levels float">' +
        (!s.walk && !s.design
          ? button('outside', House, '집 밖', '집 밖 보기', !s.cut && !s.gaze ? 'on' : '')
          : '') +
        floors.join('') +
        (s.design ? '<b class="hint">' + hints[builder.tool] + '</b>' : '') +
        (s.gaze
          ? '<b class="hint">천장 올려다보는 중</b>' +
            (manyRooms() ? button('nextRoom', DoorOpen, '다음 방', '다음 방 천장 보기') : '')
          : !s.walk && !s.design
            ? button('design', HousePlus, '방 고치기')
            : '') +
        '</div>'
  const left =
    '<div class="tools left">' +
    stack(
      button('undo', Undo2, '취소', '실행 취소', '', !history.length),
      button('redo', Redo2, '다시', '다시 실행', '', !future.length),
    ) +
    (s.design || lot
      ? ''
      : stack(
          button('move', Move, '옮기기', '물건 옮기기', tool === 'move' ? 'on' : ''),
          button('erase', Eraser, '지우기', '지우기', tool === 'erase' ? 'on' : ''),
        )) +
    '</div>'
  const walkbar = s.aerial
    ? '<div class="walkbar float">' +
      button('map', MapIcon, '마을 지도') +
      button('fit', Scan, '전체 보기') +
      (teacher ? '' : button('visit', House, '내 집으로', '내 집으로', 'primary')) +
      '</div>'
    : s.showcase
      ? '<div class="walkbar float">' +
        button('map', MapIcon, '마을 지도') +
        button('street', Footprints, '집 앞으로') +
        button('enter', DoorOpen, '집 안으로', '집 방문', 'primary', !canVisit(near)) +
        praiseButton() +
        '</div>'
      : '<div class="walkbar float">' +
        button('map', MapIcon, '마을 지도') +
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
        '</div>' +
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
        (guide === 0 || guide === 1 ? '' : s.design ? designDock() : dock()) +
        '</div>')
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
  $('main').innerHTML = markup()
  for (const on of document.querySelectorAll('.tabs .on, .chips .on'))
    on.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  update()
}
function modal(title, content, look = '') {
  dialog.className = look
  dialog.innerHTML =
    '<header class="row"><h2>' + title + '</h2>' + button('close', X, '', '닫기') + '</header>' + content
  if (!dialog.open) dialog.showModal()
  activeKeys.clear()
}
const walkHelp =
  '<p><b>마을 산책</b><br>화면을 끌어 둘러보고 방향키나 WASD로 걸어요. 지도에서 친구 집을 고르면 현관 앞으로 이동해요.</p>'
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
            ? button('unwrap', Gift, '완성하기', '완성하기', 'on')
            : button('wrap', Gift, '다시 포장', '다시 포장하기', 'soft')) +
          '</div>'
        : '') +
      looks() +
      '<div class="row">내 집 바꾸기' +
      button('templates', HousePlus, '시작 집 선택', '시작 집 선택', 'soft') +
      '</div>' +
      '<p><b>집 짓기</b><br>지붕이나 벽은 누르면 바로 바뀌어요. 가구는 끌어서 자리를 정하고 놓기를 누르세요. 마음에 안 들면 왼쪽 취소를 누르면 돼요.</p>' +
      walkHelp +
      button('save', CloudCheck, '저장 정보', '저장 정보', 'soft wide') +
      (host ? '<br><br>' + button('members', Users, '우리 반 관리', '우리 반 관리', 'soft wide') : ''),
  )
}
const codeCard = () => '<p>내 복구 코드</p><strong class="code">' + safe(recovery) + '</strong>'
// The first lesson. Each step waits for the child to do the thing itself.
const lessons = [
  ['방 그리기', '손 모양처럼 바닥을 쭉 끌어 보세요'],
  ['방 키우기', '벽을 잡고 바깥으로 끌면 방이 커져요'],
  ['지붕 고르기', '아래에서 마음에 드는 지붕을 눌러 보세요'],
  ['가구 놓기', '아래에서 가구를 하나 골라 보세요'],
]
function teach(n) {
  dialog.close()
  if (n < 2) {
    if (!s.design) action('design')
    builder.use(n ? 'pick' : 'room')
  } else {
    if (s.design) action('finish')
    shelf[n === 2 ? 1 : 2] = 0
    browse(n === 2 ? 1 : 2)
    s.cut = n === 3
  }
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
    (guide === 3 && selection ? '물건을 끌어서 자리를 정하고 <b>놓기</b>를 눌러요' : text) +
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
addEventListener('pointerdown', () => (calm = performance.now() + 2500), true)
// A hand that shows the move, until the child starts to do it.
function point(now) {
  const on = (guide === 0 || guide === 1) && s.design && !builder.busy && !dialog.open && now > calm
  hand.className = on ? 'show' : ''
  if (!on) return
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
      button('lesson:0', HousePlus, '집 짓기 시작', '집 짓기 시작', 'go') +
      button('templates', House, '다 지어진 집에서 시작', '다 지어진 집에서 시작', 'plain'),
  )
}
function welcome() {
  modal(
    '내 땅이 생겼어요!',
    '<div class="twin"><div class="deed"><b>' +
      safe(nickname) +
      '의 집</b><span>' +
      plots[s.mine].name +
      '</span><small>복구 코드</small><strong>' +
      safe(recovery) +
      '</strong></div><div><p><b>공책에 적어 두세요.</b> 다른 기기에서 내 집을 열 때 필요해요. 친구에게는 비밀!</p><p>짓는 동안에는 친구들에게 선물상자로 보여요. 다 지으면 <b>완성</b>을 눌러 짠 하고 공개해요.</p>' +
      (host
        ? '<p>이 마을을 처음 만들어서 관리자가 됐어요. 설정의 <b>우리 반 관리</b>에서 친구들의 복구 코드를 보고 자리를 비울 수 있어요.</p>'
        : '') +
      button('lesson:0', null, '적었어요, 집 지으러 가기', '적어 뒀어요', 'go') +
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
        '이 마을에 ‘' + safe(name) + '’의 집이 이미 있어요. 내 집이면 복구 코드를 입력하세요.') +
      '</p><p>코드를 모르면 선생님에게 물어보세요.</p></div><form id="recoverForm">' +
      lobby.slots('recover', '', 'minlength="6" maxlength="6" aria-label="복구 코드"') +
      '<button class="go">내 집 열기</button>' +
      button('join', null, '다른 별명 쓰기', '다른 별명 쓰기', 'plain') +
      '</form></div>',
    'pair',
  )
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
  const h = structuredClone(selection.base ?? own())
  if (item.room === -1) {
    const { area } = selection
    const key = item.type === 'facade' && area === 1 ? 'upperFacade' : item.type
    if (item.type === 'facade' && area === 0) {
      h.upperFacade ??= h.facade ?? -1
      h.tint.upperFacade ??= h.tint.facade
    } else if (item.type === 'facade' && area === undefined) {
      delete h.upperFacade
      delete h.tint.upperFacade
    }
    if (selection.room != null)
      return paintRoom(h, s.level, item.type, selection.room, item.shelf ? item.i : item.style, c)
    if (h.rooms) h.rooms = h.rooms.filter((r) => r.type !== item.type)
    if (h.off) h.off = h.off.filter((at) => !at.startsWith(item.type + ':'))
    h[key] = item.shelf ? item.i : item.style
    if (item.type === 'roof') delete h.roofless
    if (item.type === 'wall') {
      delete h.facade
      delete h.upperFacade
    }
    if (item.type === 'window' && !selection.kept) delete h.bare
    h.tint[selection.part ?? key] = c
    return h
  }
  const p = part(item.id, x, z, r, c)
  if (upstairs()) p.level = 1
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
const upstairs = () => !!own().plans && s.cut && s.level === 1
const riders = (index) =>
  own().parts.flatMap((q, i) => (fit.rest(own(), q).on === own().parts[index] ? [i] : []))
// Puts the chosen thing on the free spot nearest to where it is wanted.
function park(x, z, limit) {
  const { item, r, index } = selection
  const along = index === undefined ? [] : [index, ...riders(index)]
  const others = own().parts.filter((_, i) => !along.includes(i))
  const p = part(item.id, x, z, r)
  if (upstairs()) p.level = 1
  const spot = fit.nearest(own(), p, others, limit)
  if (spot) Object.assign(selection, { x: spot.x, z: spot.z })
  return !!spot
}
function preview() {
  s.preview = draft()
  render()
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
  if (!variant) reset()
  tool = ''
  s.cut = lining.includes(item.type) || (item.room >= 0 && item.room !== 5)
  if (!s.cut) s.level = 0
  if (item.room < 0) {
    // Pressing what is there already is for its colours, so the rest stays as it is.
    const kept = installed(item)
    const room = byRoom(item.type) ? roomNow() : null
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
  }
  if (index === undefined) {
    let at = p ?? (s.cut ? { x: 0, z: 0.45 } : { x: -3.5, z: 3.5 })
    if (!p && s.cut && own().plans) at = middleOf(own().plans[s.level], at)
    if (!at) {
      reset()
      render()
      return toast('방을 먼저 만들어요')
    }
    if (!park(at.x, at.z)) {
      reset()
      render()
      return toast('놓을 자리가 없어요. 방을 넓히거나 다른 물건을 치워 주세요')
    }
  }
  preview()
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
// What is on a shelf belongs indoors, outdoors or in both. The view goes where it can be seen.
function lookWhere() {
  if (isLot(own())) return
  const name = sections[tab]?.[shelf[tab] ?? 0][0]
  if (tab === 2 || tab === 4 || ['벽지', '바닥'].includes(name)) s.cut = true
  else if (tab === 3 || tab === 5 || ['지붕', '벽'].includes(name)) {
    s.cut = false
    s.level = 0
  }
}
function browse(n) {
  if (n === 5) {
    s.cut = false
    s.level = 0
    s.pitch = 0.35
    s.yaw = 0.33
    s.zoom = 1
  }
  tab = n
  lookWhere()
  query = ''
  page = 0
  reset()
  render()
}
function historyStep(from, to) {
  if (!from.length) return
  to.push(own())
  s.houses[s.mine] = from.pop()
  if (!own().plans) s.level = 0
  reset()
  sync()
  render()
}
function action(id, arg) {
  const n = Number(arg)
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
      if (joining) lobby.go('name', { code: joining.roomCode, name: '' })
      else lobby.go('code')
      joining = null
      render()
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
      const input = $('#codeForm input')
      if (arg === 'abc') {
        input.inputMode = 'text'
        input.blur()
        input.focus()
        break
      }
      input.value = arg === 'back' ? input.value.slice(0, -1) : (input.value + arg).slice(0, 10)
      typed(input)
      break
    }
    case 'teacher':
      lobby.teacherForm()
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
      send({ name: choosing.name, token: choosing.token, plot: choosing.spot })
      break
    case 'copyLink': {
      const link = location.origin + '/?room=' + code
      navigator.clipboard?.writeText(link).then(
        () => ($('[data-do=copyLink]').lastChild.textContent = '복사했어요'),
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
              '<br>이 브라우저로 돌아오면 바로 이어서 지어요. 다른 기기에서는 별명과 복구 코드를 입력하세요.</p>' +
              codeCard() +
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
          button('members', null, '취소', '취소', 'soft wide') +
          '<br><br>' +
          button('evicted:' + n, Trash2, '집을 지우고 비우기', '집을 지우고 비우기', 'wide'),
      )
      break
    }
    case 'evicted':
      if (!online) toast('다시 연결된 뒤에 눌러 주세요')
      else {
        deskAsked = true
        send({ type: 'evict', id: n, name: members.find((m) => m.id === n).name })
      }
      break
    case 'newcomer':
      dialog.close()
      connect(joining.roomCode, joining.name)
      break
    case 'rename':
      dialog.close()
      connect(joining.roomCode, joining.name, { from: joining.from })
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
      modal(
        '집을 완성했나요?',
        '<p>선물상자가 열리고 친구들이 내 집을 볼 수 있어요. 공개한 뒤에도 계속 고칠 수 있어요.</p>' +
          button('unwrapped', Gift, '상자 열기', '상자 열기', 'primary wide') +
          '<br><br>' +
          button('close', null, '더 지을래요', '더 지을래요', 'soft wide'),
      )
      break
    case 'unwrapped':
    case 'wrap':
      dialog.close()
      if (!online) toast('다시 연결된 뒤에 눌러 주세요')
      else {
        send({ type: 'wrap', on: id === 'wrap' })
        if (id === 'wrap') toast('다시 포장했어요. 친구들에게는 선물상자로 보여요')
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
      game.setEffects(effects)
      settings()
      break
    case 'templates': {
      const lot = isLot(own())
      modal(
        '시작 집 고르기',
        '<p>' +
          (lot
            ? '고른 집을 내 땅에 세워요. 나중에 마음대로 고칠 수 있어요.'
            : '지금 집을 바꿔요. 실행 취소로 되돌릴 수 있어요.') +
          '</p><div class="options">' +
          styles.map((label, i) => button('base:' + i, null, label)).join('') +
          '</div>' +
          (lot
            ? ''
            : button('empty', null, '가구와 정원만 비우기', '가구와 정원만 비우기', 'soft wide') +
              button('raze', null, '빈 땅에서 새로 짓기', '빈 땅에서 새로 짓기', 'soft wide')),
      )
      break
    }
    case 'lessonPlan':
      klass.plan(lesson, remaining(lesson, skew))
      break
    case 'lessonNo': {
      const next = (lesson.n ?? 0) + n
      send({ type: 'lesson', n: next < 1 ? null : Math.min(99, next) })
      break
    }
    case 'timer':
      send({ type: 'lesson', clock: Number.isNaN(n) ? arg : n })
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
      const left = lesson.quota - written()
      if (left < 1) toast('정해진 수만큼 다 썼어요')
      else klass.paper(n, 0, left)
      break
    }
    case 'kind': {
      const form = $('#letterForm')
      klass.paper(Number(form.dataset.house), n, lesson.quota - written(), form.text.value)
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
    case 'base':
      dialog.close()
      changeMode(false)
      s.cut = id === 'empty'
      change(
        id === 'base'
          ? {
              ...asPlan(n === 1 ? modern() : { ...starter(n), ledge: [0, 6].includes(n) ? 8 : -1 }),
              framed: true,
              open: own().open,
            }
          : { ...own(), parts: [], walls: [] },
      )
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
      render()
      break
    case 'level':
      if (s.walk) return goToFloor(s.inside, n)
      reset()
      s.cut = true
      s.level = n
      render()
      break
    case 'outside':
      reset()
      if (shelf[1] === ceilings) shelf[1] = 0
      s.cut = false
      s.level = 0
      render()
      break
    case 'design': {
      // The storey in view, or that of the part just pressed.
      const storeyNow = fixture?.level || (s.cut ? s.level : 0)
      dialog.close()
      reset()
      if (shelf[1] === ceilings) shelf[1] = 0
      builder.use(arg ?? (isLot(own()) ? 'room' : 'pick'))
      s.design = true
      s.level = storeyNow
      // Seen almost from above and square on, like drawing on paper.
      s.yaw = 0.06
      s.cut = true
      s.grid = true
      s.zoom = 1
      render()
      break
    }
    case 'finish':
      // Step back and look at the whole house, roof and all.
      leaveDesign()
      reset()
      s.grid = s.cut = false
      s.yaw = 0.475
      s.level = 0
      render()
      break
    case 'use':
      builder.use(arg)
      if (arg === 'stair') s.level = 0
      render()
      break
    case 'spin':
      builder.turn()
      render()
      break
    case 'dropPicked':
      builder.erase()
      render()
      break
    case 'copyFloor':
      builder.copy()
      render()
      break
    case 'move':
    case 'erase': {
      const next = tool === id ? '' : id
      reset()
      tool = next
      render()
      break
    }
    case 'in':
    case 'out': {
      s.fullMap = false
      const lens = s.gaze ?? s
      lens.zoom = Math.min(
        2.3,
        Math.max(s.aerial ? mapZoom() : 0.68, lens.zoom * (id === 'in' ? 1.16 : 1 / 1.16)),
      )
      if (s.aerial) update()
      else game.draw(seen())
      break
    }
    case 'ccw':
    case 'cw':
      ;(s.gaze ?? s).yaw += ((id === 'ccw' ? 1 : -1) * Math.PI) / 8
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
        page = 0
        render()
      } else browse(tab)
      break
    case 'next':
      page = (page + 1) % pages
      render()
      break
    case 'prev':
      page--
      render()
      break
    case 'shelf':
      shelf[tab] = n
      page = 0
      reset()
      lookWhere()
      render()
      break
    case 'filter':
      filters()
      break
    case 'style':
    case 'clear':
      dialog.close()
      style = id === 'clear' || style === n ? -1 : n
      page = 0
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
      selection.c = selection.c === colors[n] ? null : colors[n]
      selection.item.room < 0 ? install() : preview()
      break
    case 'turn':
      selection.r = (selection.r + 1) % 4
      if (!park(selection.x, selection.z)) toast('돌릴 자리가 없어요')
      preview()
      break
    case 'cancel':
      reset()
      render()
      break
    case 'variants':
      variant = !variant
      page = 0
      render()
      break
    case 'repaint': {
      const item = current(fixture.kind)
      reset()
      choose(item)
      break
    }
    case 'tintOf': {
      // Colours go to the frame, the bars or the shutters. What was chosen so far stays.
      const part = arg === 'window' ? undefined : arg
      selection = { ...selection, base: own(), kept: true, part, c: own().tint[arg] ?? null }
      render()
      break
    }
    case 'nextRoom': {
      const rooms = roomsOf(own().plans[s.level])
      const at = rooms.findIndex((r) => r.has(roomNow()))
      ;[lastRoom] = rooms[(at + 1) % rooms.length]
      reset()
      s.gaze = null
      render()
      break
    }
    case 'span':
      roomwise = arg === 'room'
      selection.room = roomwise ? roomNow() : null
      install()
      if (roomwise && !s.gaze) toast('바꾸고 싶은 방을 누르세요')
      break
    case 'clad':
      selection.area = arg === 'all' ? undefined : n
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
    case 'frame': {
      change({ ...asPlan(own()), framed: n ? true : undefined })
      break
    }
    case 'panes':
      reset()
      change({ ...own(), bare: n ? true : undefined })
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
      const [to, i] = homeOf(fixture.kind)
      shelf[to] = i
      tab = to
      page = 0
      query = ''
      reset()
      render()
      break
    }
    case 'scrap': {
      const h = structuredClone(own())
      h.parts.splice(selection.index, 1)
      change(h)
      break
    }
    case 'apply':
      change(s.preview)
      break
  }
}
// Six digits is a whole code, so carry on without another press.
function typed(input) {
  lobby.type(input)
  if (input.name !== 'code' || !/^\d{6}$/.test(input.value)) return
  const { value } = input
  setTimeout(() => {
    if (front && lobby.at().step === 'code' && lobby.at().code === value) toName()
  }, 320)
}
function toName() {
  lobby.go('name')
  render()
  $('#nameForm input').focus()
}
document.addEventListener('input', (e) => {
  if (e.target.closest('.slots')) typed(e.target)
  else if (e.target.closest('#nameForm')) lobby.at().name = e.target.value
})
$('main').addEventListener('submit', (e) => {
  e.preventDefault()
  const { code: roomCode, name } = lobby.at()
  if (e.target.id === 'codeForm') return toName()
  if (!name.trim()) return
  if (!roomCode) return action('toCode')
  e.target.querySelector('input').blur()
  lobby.go('name', { busy: true })
  render()
  enterRoom(roomCode, name.trim())
})
document.addEventListener('click', (e) => {
  const key = e.target.closest('[data-do]')?.dataset.do
  if (!key) return
  action(...key.split(':'))
  if (!/^(step|apply|undo|redo)/.test(key)) noises.play('click')
})
dialog.addEventListener('submit', (e) => {
  e.preventDefault()
  const data = new FormData(e.target)
  if (e.target.id === 'goalForm') return send({ type: 'lesson', goal: data.get('goal') })
  if (e.target.id === 'timeForm') return send({ type: 'lesson', clock: Number(data.get('minutes')) })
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
    render()
  } else if (e.target.id === 'openForm') openVillage(data.get('mode'))
  else if (e.target.id === 'keyForm')
    connect(data.get('code').trim().toUpperCase(), '', {
      teacherKey: data.get('key').trim().toUpperCase(),
    })
  else if (e.target.id === 'recoverForm') {
    connect(joining.roomCode, joining.name, { recover: data.get('recover') })
  }
})

dialog.addEventListener('change', (e) => {
  if (e.target.name === 'mode' && $('.invite')) send({ type: 'settings', mode: e.target.value })
})

function localPoint(e) {
  const point = game.point(
    e.clientX,
    e.clientY,
    s.cut ? 0.16 + (s.level && own().plans ? storey : 0) : 0.03,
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
      const i = plots.findIndex((a) => Math.abs(a.x - p.x) < 6 && Math.abs(a.z - p.z) < 6)
      if (i >= 0) showcase(i)
    }
    return
  }
  if (s.walk) {
    const p = game.point(e.clientX, e.clientY, s.inside !== null ? s.level * storey : 0)
    if (p) walkingTo = p
    return
  }
  const { x, z } = localPoint(e)
  if (tool === 'erase' || tool === 'move') {
    const h = structuredClone(own())
    let nearest = 0.99,
      index = -1
    h.parts.forEach((p, i) => {
      if (h.plans && (p.level ?? 0) !== (s.cut ? s.level : 0)) return
      const distance = Math.hypot(p.x - x, p.z - z)
      if (distance <= nearest) {
        index = i
        nearest = distance
      }
    })
    const hit = game.pickObject(e.clientX, e.clientY, s.mine)
    if (typeof hit === 'string' && !hit.startsWith('wall')) {
      if (tool === 'move') return toast('이건 끌어서 못 옮겨요. 창문과 문은 방 고치기에서 옮겨요')
      const rubbing = tool
      touch(hit)
      dropFixture(false)
      tool = rubbing
      return render()
    }
    if (typeof hit === 'number') index = hit
    const wall = h.walls.findIndex((w) => hitWall(x, z, w, 0.32))
    if (tool === 'erase' && wall >= 0) {
      h.walls.splice(wall, 1)
      change(h)
      return
    }
    if (index === -1) return toast('물건 아래쪽을 눌러 주세요')
    if (tool === 'move') choose(lookup[h.parts[index].id], index)
    else {
      h.parts.splice(index, 1)
      change(h)
    }
  } else if (selection?.item.room >= 0) {
    if (Math.abs(x) > reach.x || Math.abs(z) > reach.z) return toast('내 집과 마당 안에 놓아 주세요')
    if (!park(x, z, 1.6)) return toast('여기엔 놓을 자리가 없어요')
    preview()
  } else if (!tool && selection?.room != null) {
    // Painting goes on from room to room with every press.
    const cell = edge(Math.floor(x * 2 + 10), Math.floor(z * 2 + 8))
    if (!layout(own().plans[s.level]).cells.has(cell)) return toast('바꾸고 싶은 방의 바닥을 누르세요')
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
  const index = selection.index ?? s.preview.parts.length - 1
  const at = game.pickObject(e.clientX, e.clientY, s.mine) === index && localPoint(e)
  return at ? { x: at.x - selection.x, z: at.z - selection.z } : null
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
  if (fingers.size < 2) pinch = null
}
canvas.onpointerdown = (e) => {
  if (e.pointerType === 'touch') {
    if (e.isPrimary) fingers.clear()
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (fingers.size === 2 && !front) {
      // The first finger was not drawing or turning after all.
      if (drag?.building) builder.cancel()
      drag = null
      pinch = { from: spread(), zoom: (s.gaze ?? s).zoom }
      canvas.setPointerCapture(e.pointerId)
      return
    }
  }
  if (!e.isPrimary || e.button !== 0) return
  canvas.setPointerCapture(e.pointerId)
  drag = {
    anchor: s.aerial ? game.point(e.clientX, e.clientY, 0) : null,
    x: e.clientX,
    y: e.clientY,
    building: s.design && builder.start(e),
    item: grab(e),
    pitch: (s.gaze ?? s).pitch,
    yaw: (s.gaze ?? s).yaw,
    moved: false,
  }
  walkingTo = null
}
canvas.onpointermove = (e) => {
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pinch) {
    s.fullMap = false
    const least = s.aerial ? mapZoom() : 0.68
    ;(s.gaze ?? s).zoom = Math.min(2.3, Math.max(least, (pinch.zoom * spread()) / pinch.from))
    if (s.aerial) update()
    else game.draw(seen())
    return
  }
  if (!e.isPrimary) return
  if (!drag) {
    if (s.design && e.pointerType !== 'touch') builder.hover(e)
    return
  }
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  if (Math.abs(dx) + Math.abs(dy) < 5 && !drag.moved) return
  drag.moved = true
  if (drag.building) return builder.move(e)
  if (drag.item) {
    const at = localPoint(e)
    if (!at) return
    const x = Math.max(-reach.x, Math.min(reach.x, at.x - drag.item.x)),
      z = Math.max(-reach.z, Math.min(reach.z, at.z - drag.item.z)),
      was = selection.x + ',' + selection.z
    if (park(x, z, 2.5) && was !== selection.x + ',' + selection.z) {
      s.preview = draft()
      update()
    }
    return
  }
  if (s.aerial && drag.anchor) {
    const cursor = game.point(e.clientX, e.clientY, 0)
    if (!cursor) return
    s.pos = {
      x: Math.max(-42, Math.min(42, s.pos.x + drag.anchor.x - cursor.x)),
      z: Math.max(-3, Math.min(101, s.pos.z + drag.anchor.z - cursor.z)),
    }
    game.draw(seen())
    return
  }
  {
    const lens = s.gaze ?? s
    lens.yaw = drag.yaw - dx * 0.008
    lens.pitch = Math.min(
      1.32,
      Math.max(s.gaze || (s.walk && !s.aerial && !s.showcase) ? -1.24 : 0.2, drag.pitch + dy * 0.006),
    )
    game.draw(seen())
  }
}
canvas.onpointerup = (e) => {
  lift(e)
  if (!drag || !e.isPrimary) return
  if (drag.building) builder.finish(e, drag.moved)
  else if (!drag.moved) tap(e)
  else if (s.aerial) update()
  drag = null
}
canvas.onpointercancel = (e) => {
  lift(e)
  if (drag?.building) builder.cancel()
  drag = null
}
canvas.onwheel = (e) => {
  e.preventDefault()
  if (front) return
  action(e.deltaY < 0 ? 'in' : 'out')
}
const steps = ['arrowup', 'arrowleft', 'arrowdown', 'arrowright']
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('[data-do^="step"]')
  if (el) {
    el.setPointerCapture(e.pointerId)
    activeKeys.add(steps[Number(el.dataset.do.slice(-1))])
    walkingTo = null
  }
})
for (const event of ['pointerup', 'pointercancel'])
  document.addEventListener(event, () => steps.forEach((k) => activeKeys.delete(k)))
onblur = () => activeKeys.clear()
onkeydown = (e) => {
  if (dialog.open || front || choosing) return
  const key = e.key.toLowerCase()
  if (s.design && (key === 'delete' || key === 'backspace')) action('dropPicked')
  if (s.design && key === 'r') action('spin')
  if (s.design && key === 'escape') return action(builder.tool === 'pick' ? 'finish' : 'use', 'pick')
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
    if (key === 'e' && !e.repeat) enter()
  }
}
onkeyup = (e) => activeKeys.delete(e.key.toLowerCase())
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
  render()
}
function underfoot() {
  const { x, z } = s.pos
  if (s.inside !== null || bridgeHeight(x, z)) return 'wood'
  return clearOfStreets(x, z, 0) ? 'grass' : 'path'
}
let last = 0,
  strode = 0,
  listenAt = 0,
  tickAt = 0,
  refreshAt = { x: 0, z: 0 }
function step(now) {
  requestAnimationFrame(step)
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
  game.animate(Math.min(0.25, (now - last) / 1000), dialog.open)
  game.draw(seen())
  follow()
  point(now)
  if (now > tickAt) {
    tickAt = now + 250
    tick()
  }
  if (choosing) placePins()
  const distance = Math.min(0.14, (now - last) * 0.004)
  last = now
  if (!s.walk || s.aerial || s.showcase || dialog.open || (!activeKeys.size && !walkingTo)) return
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
  strode += moved * distance
  if (strode > 0.85) {
    strode = 0
    noises.step(underfoot())
  }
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
      const stairs = plans[0].stair
      if (stairs) nextLevel = stairRoute(stairs, s.level, pos.x - px, pos.z - pz, X, Z)
      if (nextLevel === null) return false
      const plan = plans[nextLevel]
      if (blocked(plan, X, Z)) return false
      if (!onFloor(plan, X, Z)) {
        const out =
          s.level === 0 &&
          layout(plan).segments.some((w) => w.type === 'door' && w.normal && touches(w, X, Z, 0.21))
        if (out) visit(inside)
        return out
      }
    } else {
      const halfDepth = (house.depth ?? 4.5) / 2
      if (Z > halfDepth - 0.2 && Math.abs(X) < 0.74) {
        visit(inside)
        return true
      }
      if (
        Math.abs(X) > (house.width ?? 6) / 2 - 0.23 ||
        Math.abs(Z) > halfDepth - 0.17 ||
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
    if (x < -46 || x > 46 || z < -6 || z > 101) return false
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
        let wall, door
        if (ground) {
          wall = blocked(ground, X, Z) || onFloor(ground, X, Z)
          door = layout(ground).segments.some(
            (w) => w.type === 'door' && w.normal && touches(w, X, Z, 0.2),
          )
        } else {
          wall =
            Math.abs(X) < (house.width ?? 6) / 2 + 0.2 && Math.abs(Z) < (house.depth ?? 4.5) / 2 + 0.34
          door = wall && Math.abs(X) < 0.72 && Z > 0
        }
        if (door && canVisit(i)) {
          near = i
          enter()
          return true
        }
        if (wall || door) return false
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
  if (Math.hypot(refreshAt.x - x, refreshAt.z - z) > 4) {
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
function enterRoom(roomCode, name) {
  const last = read('room', null)
  const from =
    last?.code === roomCode && !last.teacher ? last.name : read(seat('key', roomCode), null) ? '' : null
  if (from === null || from === name || read(seat('key', roomCode, name), null))
    return connect(roomCode, name)
  joining = { roomCode, name, from }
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
async function openVillage(mode) {
  try {
    const res = await fetch('/new?mode=' + mode, { method: 'POST' })
    if (!res.ok) throw Error()
    const made = await res.json()
    lobby.rememberRoom(made.code, made.key)
    connect(made.code, '', { teacherKey: made.key })
  } catch {
    lobby.teacherForm('마을을 열지 못했어요. 인터넷을 확인하고 다시 눌러 주세요')
  }
}
function manage(roomCode) {
  const room = lobby.myRooms().find((r) => r.code === roomCode)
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
  s.houses = saves()
  s.gifts = {}
  leaveDesign()
  front = true
  lobby.go('title')
  overview()
}
// Fill the village with what the room sent. A plot without an owner is an empty lot.
function settle(data) {
  if (data.lesson) takeLesson(data.lesson)
  letters = data.letters ?? []
  posted = new Map(data.posted)
  names = {}
  s.houses = plots.map(() => null)
  s.gifts = {}
  praises.clear()
  for (const p of data.praises ?? []) stick(...p)
  for (const p of data.plots) {
    names[p.id] = p.name
    s.houses[p.id] = p.house ?? null
    s.gifts[p.id] = p.gift
  }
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
  !!code && !teacher && !!lesson?.quota && i !== s.mine && !!names[i] && !s.gifts[i]
// The finished house with the emptiest mailbox, so that nobody is left without a letter.
const emptiest = () =>
  plots
    .map((_, i) => i)
    .filter(canWrite)
    .sort((a, b) => (posted.get(a) ?? 0) - (posted.get(b) ?? 0))[0]
function openMail() {
  if (teacher) return klass.allLetters(letters, Object.keys(names).map(Number), lesson?.quota ?? 0)
  klass.mailbox(letters, s.mine, lesson?.quota ?? 0)
  store(seat('mail', code, nickname), Math.max(0, ...letters.map((l) => l.id)))
}
let deskTimer
// Joins and saves both arrive as updates, so gather them before asking for the list again.
function refreshDesk() {
  if (!teacher || deskTimer) return
  deskTimer = setTimeout(() => {
    deskTimer = null
    if ($('.invite')) send({ type: 'members' })
  }, 800)
}
// from: take over the seat this device holds under another nickname. recover: a code typed by the child.
function connect(roomCode, name, { from, recover, teacherKey } = {}) {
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
  ws.onopen = () => send(teacherKey ? { teacher: teacherKey } : { name, token, recover })
  ws.onmessage = (e) => {
    if (socket !== ws) return
    const data = JSON.parse(e.data)
    const { id, type } = data
    if (type === 'ready' && data.teacher) {
      const again = teacher && code === roomCode
      code = roomCode
      teacher = teacherKey
      online = true
      front = false
      lobby.rememberRoom(code, teacher)
      store('room', { code, teacher: true })
      settle(data)
      if (again) {
        if (s.inside !== null && !canVisit(s.inside)) visit(s.inside)
        else render()
        return
      }
      overview(true)
      action('members')
    } else if (type === 'ready') {
      // After a dropped connection, carry on where the child was instead of starting over.
      const again = code === roomCode && nickname === name && s.mine === id
      code = roomCode
      nickname = name
      s.mine = id
      online = true
      front = false
      choosing = null
      recovery = data.recovery
      host = data.host
      store(seat('key', code, name), data.token)
      const unsaved = read(seat('pending', code, from ?? name), null)
      if (from !== undefined) for (const kind of ['key', 'pending']) forget(seat(kind, code, from))
      from = recover = undefined
      store('room', { code, name })
      settle(data)
      saveStatus = '저장됨'
      if (unsaved) s.houses[id] = keepInYard(unsaved)
      const mended = mend(s.houses[id])
      if (unsaved || mended !== s.houses[id]) {
        s.houses[id] = mended
        sync()
      }
      if (again) {
        if (s.inside !== null && !canVisit(s.inside)) visit(s.inside)
        else render()
        return
      }
      history = []
      future = []
      changeMode(false)
      toast(code + ' 마을에 입장했어요')
      if (data.fresh) welcome()
    } else if (type === 'choose') {
      settle(data)
      if (data.lost) toast('방금 다른 친구가 고른 필지예요. 다시 골라 주세요')
      const started = choosing
      choosing = { roomCode, name, token, spot: null }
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
      if (same && $('.invite')) return
      if (!deskAsked && !$('.invite')) return
      deskAsked = false
      if (host) lobby.memberList(members, s.mine)
      else lobby.classroom({ ...desk, code, link: location.origin + '/?room=' + code, list: members })
    } else if (type === 'lesson') {
      const before = takeLesson(data.lesson)
      if (!teacher && !front) {
        if (lesson.ends && !before?.ends && before?.left === null)
          toast('시작! ' + (lesson.goal ? lesson.goal + ' · ' : '') + clockText(remaining(lesson, skew)))
        else if (lesson.quota > (before?.quota ?? 0))
          toast('친구들 집에 후기와 편지를 ' + lesson.quota + '통 남겨 보세요')
      }
      if ($('.plan')) klass.plan(lesson, remaining(lesson, skew))
      if (!s.design && !drag) render()
      else if ($('#brand')) $('#brand').outerHTML = markup().match(/<button id="brand".*?<\/button>/s)[0]
    } else if (type === 'letters') {
      posted = new Map(data.posted)
      const had = unread()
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
      if (type === 'update') {
        names[id] = data.name
        s.gifts[id] = data.gift
        // Our own house comes back only to say that the box was opened or closed.
        if (id !== s.mine || teacher || choosing) s.houses[id] = data.house ?? null
        if (data.opened) {
          game.unwrap(id)
          noises.play('unwrap')
          if (id === s.mine && !teacher && !choosing) showcase(id)
          else toast(data.name + '의 집이 완성됐어요!')
        }
      } else {
        delete names[id]
        praises.delete(id)
        for (const given of praises.values()) given.delete(id)
        s.houses[id] = null
        s.gifts[id] = false
      }
      if (choosing?.spot === id) {
        choosing.spot = null
        toast('방금 다른 친구가 고른 필지예요')
      }
      refreshDesk()
      if (s.inside === id && (!canVisit(id) || (s.level && !data.house.plans?.[1].edges.length)))
        visit(id)
      // Replacing the buttons mid-press would swallow the tap, so leave them unless they changed.
      else if (markup() !== before) render()
      else update()
    } else if ((type === 'saved' || type === 'rejected') && data.seq === seq) {
      if (type === 'saved') {
        forget(seat('pending', code, nickname))
        saveStatus = '저장됨'
      } else {
        saveStatus = '저장 안 됨'
        toast('집을 저장하지 못했어요. 방금 바꾼 것을 되돌려 보세요')
      }
      if ($('#status')) $('#status').textContent = saveStatus
    }
  }
  ws.onclose = (e) => {
    if (socket !== ws) return
    online = false
    if (e.code >= 4000) return refused(e.code, roomCode, name, from, teacherKey)
    saveStatus = '다시 연결 중'
    if (front) toast('마을에 연결하고 있어요')
    render()
    setTimeout(() => {
      if (socket === ws) connect(roomCode, name, { from, recover, teacherKey })
    }, 2500)
  }
}
function refused(reason, roomCode, name, from, teacherKey) {
  if (code || choosing) showFront()
  socket = null
  if (!front && reason !== 4003) showFront()
  // Back to the step that can put it right.
  const again = (message, step = 'name') => {
    lobby.go(step, { code: step === 'name' ? roomCode : '', name, message })
    render()
  }
  lobby.at().busy = false
  const wrong =
    reason === 4007
      ? '코드를 너무 많이 틀렸어요. 1분 뒤에 다시 해 주세요.'
      : '코드가 달라요. 다시 확인해 주세요.'
  if (reason === 4001) again('마을에 빈 땅이 없어요. 선생님에게 말해 주세요.', 'code')
  else if (reason === 4002 && from !== undefined) again('다른 친구가 쓰는 별명이에요.')
  else if (reason === 4002) recoverForm(roomCode, name)
  else if (reason === 4003) toast('다른 기기에서 내 집을 열었어요')
  else if (reason === 4005) {
    forget('room')
    forget(seat('key', roomCode, name))
    again('선생님이 내 자리를 비웠어요. 다시 입장하면 새 필지를 받아요.')
  } else if (reason === 4006 || reason === 4007)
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
requestAnimationFrame(step)
const previous = read('room', null)
if (previous && !previous.teacher) claimOldSeat(previous.code, previous.name)
if (!demo) {
  showFront()
  const invited = route.get('room')?.toUpperCase()
  if (invited && (previous?.teacher || invited !== previous?.code)) {
    lobby.go('name', { code: invited })
    render()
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
    quiet(on, was = (window.__was ??= { refresh: game.refresh, draw: game.draw })) {
      Object.assign(game, on ? { refresh() {}, draw() {} } : was)
      if (!on) game.refresh(seen())
    },
  }
