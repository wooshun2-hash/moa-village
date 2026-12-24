import { createBuilder, hints } from './builder.js'
import { createLobby } from './lobby.js'
import { advance, bumps } from './walk.js'
import { furnitureSolids } from './solids.js'
import { createSound } from './sound.js'
import { bridgeHeight, clearOfStreets, intoRiver, riverX } from './streets.js'
import {
  stairRoute,
  stairPosition,
  storey,
  samplePlans,
  layout,
  blocked,
  onFloor,
  landing,
  touches,
} from './plan.js'
import { shelfNames } from './collection.js'
import { demoHouses, modern } from './demo.js'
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
  Grid2X2,
  Layers,
  Plus,
  Minus,
  RotateCw,
  RotateCcw,
  Scan,
  Star,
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
  Map as MapIcon,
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
} from 'lucide'
import { styles, lookup, items, starter, plots, featured, colors, rooms, part, home } from './catalog.js'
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
const initial = read(saveKey, planDemo ? twoStorey() : demo ? modern() : starter())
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
  houses: demoHouses(initial),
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
  tab = 0,
  page = 0,
  style = -1,
  room = -1,
  shelf = -1,
  architecture = '',
  query = '',
  favorites = false,
  tool = '',
  selection = null,
  variant = false
let near = home,
  toastTimer,
  saveStatus = '저장됨',
  walkingTo,
  drag,
  activeKeys = new Set()
const tabs = ['추천', '건축', '가구', '정원', '소품', '외관']
const icons = [Star, House, Armchair, Trees, Lamp, HousePlus]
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
const buildTools = [
  ['pick', Hand, '옮기기'],
  ['room', Square, '방'],
  ['wall', BrickWall, '벽'],
  ['doors', DoorOpen, '문'],
  ['windows', PanelsTopLeft, '창문'],
  ['stair', ArrowUpRight, '계단'],
  ['erase', Eraser, '지우개'],
]
function update() {
  if (s.design) return builder.refresh()
  s.title = front
  game.refresh(s)
  game.draw(s)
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
function change(h) {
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
  selection = null
  s.preview = null
  tool = ''
  variant = false
}
function changeMode(walk) {
  leaveDesign()
  s.showcase = false
  s.level = 0
  if (!walk) {
    tab = 0
    shelf = room = style = -1
    architecture = query = ''
    favorites = false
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
const finished = (i) => !!s.houses[i] && !s.gifts[i]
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
const canVisit = (i) => !!s.houses[i] && (!!teacher || i === s.mine || s.houses[i].open)
function catalogue() {
  if (variant && selection) {
    return items.filter((a) => a.type === selection.item.type && a.kind === selection.item.kind)
  }
  const all = items.filter((a) => {
    if (favorites) return saved.includes(a.id)
    if (query)
      return ((a.shelf ?? styles[a.style]) + a.name)
        .replaceAll(' ', '')
        .includes(query.replaceAll(' ', ''))
    if (shelf >= 0) return a.group === shelf
    if (architecture) return a.type === architecture
    if (room >= 0) return a.room === room && (style < 0 || a.style === style)
    if (tab === 5)
      return a.group === 14 || a.type === 'facade' || ['roof', 'window', 'wall', 'door'].includes(a.type)
    if (tab === 1 && a.room !== -1) return false
    if (a.type === 'extra' && tab > 1) {
      return tab === (a.room === 5 ? 3 : a.group === 1 ? 2 : 4) && style < 0
    }
    if (tab > 1 && a.type !== ['', '', 'furniture', 'garden', 'decor'][tab]) return false
    return style < 0 || style === a.style
  })
  if (tab === 5 && !favorites && !query && shelf < 0 && room < 0)
    return [
      ...all.filter((a) => a.group === 14),
      ...all.filter((a) => a.type === 'facade'),
      ...all.filter((a) => a.group == null),
    ]
  if (favorites || query || style >= 0 || shelf >= 0) return all
  const start = tab === 0 && room === -1 ? featured.map((id) => lookup[id]) : []
  const reps = new Map()
  for (const item of all) {
    const key = item.type + item.kind
    if (item.shelf || item.room === -1 || item.style === (item.kind * 3) % 8)
      reps.set(item.room === -1 ? item.id : key, item)
  }
  const ordered = [...start, ...reps.values(), ...all]
  return Array.from(new Map(ordered.map((item) => [item.id, item])).values())
}
function leaveDesign() {
  s.design = false
  builder.clear()
  builder.paint()
}
function designDock() {
  const empty = s.level && !builder.plans[1].edges.length
  return (
    '<section id="dock" class="design"><nav><b>' +
    hints[builder.tool] +
    '</b>' +
    (empty ? button('copyFloor', Copy, '1층 모양 그대로', '1층 모양 그대로 올리기', 'stylebtn') : '') +
    button('finish', Check, '완료', '설계 끝내기', 'primary') +
    '</nav><div class="kit">' +
    buildTools
      .map(([id, icon, name]) => button('use:' + id, icon, name, name, builder.tool === id ? 'on' : ''))
      .join('') +
    '</div></section>'
  )
}
function dock() {
  const n = innerWidth < 530 ? 4 : innerWidth < 760 ? 5 : innerWidth < 970 ? 6 : 8
  const all = catalogue(),
    count = Math.max(1, Math.ceil(all.length / n))
  pages = count
  page = Math.min(Math.max(0, page), count - 1)
  const cards = all
    .slice(page * n, page * n + n)
    .map((item) => {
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
        '" title="' +
        (item.shelf ?? styles[item.style]) +
        ' · ' +
        item.name +
        '">' +
        styleTag +
        '<span class="art ' +
        (item.shelf ? 'moreArt' : '') +
        '" style="background-position:' +
        ((idx % 16) / 15) * 100 +
        '% ' +
        (Math.floor(idx / 16) / (item.shelf ? 14 : 27)) * 100 +
        '%"></span><strong>' +
        label +
        '</strong></button>'
      )
    })
    .join('')
  const back = button('back', ChevronLeft, '목록')
  const nav = architecture
    ? back +
      '<b>' +
      { wall: '외벽', roof: '지붕', window: '창문', door: '현관문' }[architecture] +
      '</b>'
    : shelf >= 0
      ? back + '<b>' + shelfNames[shelf] + '</b>'
      : variant
        ? back + '<b>' + selection.item.name + ' 디자인</b>'
        : query
          ? back + '<b>“' + safe(query) + '” 검색 결과</b>'
          : favorites
            ? back + '<b>즐겨찾기</b>'
            : room >= 0
              ? back + '<b>' + rooms[room] + '</b>'
              : [0, 1, 5, 2, 3, 4]
                  .map((i) => button('tab:' + i, icons[i], tabs[i], tabs[i], tab === i ? 'on' : ''))
                  .join('')
  const filter =
    (tab === 5
      ? button('outdoorMenu', Blocks, '품목별', '외관 품목별로 찾기', 'stylebtn')
      : button('shelves', Blocks, '품목별', '품목별로 찾기', 'stylebtn')) +
    (tab === 1 ? button('design', HousePlus, '방 만들기', '방과 벽 만들기', 'stylebtn') : '') +
    (tab === 5
      ? button('showcase', Camera, '감상', '외관 감상', 'stylebtn')
      : button(
          'filter',
          null,
          (style >= 0 ? styles[style] : '모든 스타일') + svg(ChevronDown),
          '스타일 및 공간별 필터',
          'stylebtn',
        )) +
    button('search', Search, '', '검색') +
    button('favorites', Heart, '', '즐겨찾기', favorites ? 'on' : '')
  return (
    '<section id="dock"><nav><div class="tabs">' +
    nav +
    '</div><div class="filters">' +
    filter +
    '</div></nav><div class="cards">' +
    (count > 1 && page ? button('prev', ChevronLeft, '', '이전 목록', 'arrow') : '') +
    (cards ||
      '<div class="card">' +
        (favorites ? '아이템을 고른 뒤 하트를 눌러 담아 보세요' : '조건에 맞는 아이템이 없어요') +
        '</div>') +
    (count > 1
      ? button('next', ChevronRight, '', '다음 목록 ' + (page + 1) + ' / ' + count, 'arrow')
      : '') +
    '</div></section>'
  )
}
function actions() {
  if (s.design) {
    const stairs = builder.tool === 'stair' || builder.picked?.kind === 'stair'
    if (!stairs && !builder.picked) return ''
    return (
      '<div class="actionBar float">' +
      (stairs ? button('spin', RotateCw, '방향 바꾸기') : '') +
      (builder.picked
        ? button(
            'dropPicked',
            Trash2,
            { wall: '벽', doors: '문', windows: '창문', stair: '계단' }[builder.picked.kind] + ' 지우기',
          )
        : '') +
      '</div>'
    )
  }
  if (tool)
    return (
      '<div class="actionBar float">' +
      {
        erase: '지울 물건이나 칸막이를 눌러요',
        move: '옮길 물건을 눌러요',
      }[tool] +
      button('cancel', X, '', '닫기') +
      '</div>'
    )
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
    '<div class="actionBar float">' +
    button('cancel', X, '', '취소') +
    button('heart', Heart, '', '즐겨찾기에 담기', saved.includes(item.id) ? 'on' : '') +
    (item.type === 'facade' && own().plans
      ? [0, 1]
          .map((i) =>
            button(
              'clad:' + i,
              null,
              i + 1 + '층',
              i + 1 + '층 외장재',
              Number(!!selection.upper) === i ? 'on' : '',
            ),
          )
          .join('')
      : item.group === 14
        ? button('strip', Trash2, '', '장식 제거', '', own()[item.type] == null)
        : item.shelf
          ? button('shelves', Blocks, item.shelf, '품목별로 찾기')
          : button('variants', Blocks, '디자인', '디자인 8종 보기', variant ? 'on' : '')) +
    '<div class="swatches">' +
    swatches +
    '</div>' +
    (item.room >= 0 ? button('turn', RotateCw, '', '물건 회전') : '') +
    button('apply', Check, item.room < 0 ? '적용' : '놓기', '적용', 'primary') +
    '</div>'
  )
}
function stack(...buttons) {
  return '<div class="float stack">' + buttons.join('') + '</div>'
}
function markup() {
  if (front) return lobby.front()
  const brand =
    '<button id="brand" class="float" title="처음 화면으로" aria-label="처음 화면으로" data-do="home"><img alt="" src="/house.png"><h1>우리 반 마을</h1><span class="group"><i class="dot"></i>' +
    (code || choosing ? safe(code || choosing.roomCode) : demo ? '샘플 마을' : '혼자 짓기') +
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
      ? button('members', School, '우리 반 관리', '우리 반 관리', 'on')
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
  const label = floorHouse?.plans
    ? '<div class="levels float">' +
      (!s.walk && !s.design ? button('outside', House, '외관', '외관', !s.cut ? 'on' : '') : '') +
      [0, 1]
        .map((i) =>
          button(
            'level:' + i,
            null,
            i + 1 + '층',
            i + 1 + '층',
            (s.walk || s.cut) && s.level === i ? 'on' : '',
            s.walk && !layout(floorHouse.plans[i]).cells.size,
          ),
        )
        .join('') +
      (!s.walk && !s.design ? button('design', HousePlus, '방 만들기') : '') +
      '</div>'
    : '<div class="hero">' +
      svg(MapPin) +
      safe(s.walk ? titleFor(near) : s.cut ? '집 안' : titleFor(s.mine)) +
      '</div>'
  const left =
    '<div class="tools left">' +
    stack(
      button('undo', Undo2, '', '실행 취소', '', !history.length),
      button('redo', Redo2, '', '다시 실행', '', !future.length),
    ) +
    (s.design
      ? ''
      : stack(
          button('cut', Layers, '', s.cut ? '지붕 보기' : '실내 보기', s.cut ? 'on' : ''),
          button('grid', Grid2X2, '', '격자', s.grid ? 'on' : ''),
          button('design', HousePlus, '', '방과 벽 만들기'),
        ) +
        stack(
          button('move', Move, '', '물건 옮기기', tool === 'move' ? 'on' : ''),
          button('erase', Eraser, '', '지우기', tool === 'erase' ? 'on' : ''),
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
              : s.houses[near]
                ? '닫힌 집'
                : s.gifts[near]
                  ? '짓는 중'
                  : '빈 터',
          '집 방문',
          'primary',
          !canVisit(near),
        ) +
        (s.inside === null
          ? button('showcase', Camera, '외관')
          : teacher
            ? ''
            : button('visit', House, '내 집')) +
        praiseButton() +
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
    (s.aerial || s.showcase ? '' : label) +
    right +
    (s.walk ? walkbar : left + (s.design ? designDock() : dock()) + actions())
  )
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
  $('main').innerHTML = markup()
  if (variant || query || favorites || room >= 0 || tab > 0)
    $('.tabs .on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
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
      '<p><b>집 짓기</b><br>부품을 골라 색과 모양을 바꿔 봐요. 가구는 바닥을 눌러 위치를 정하고 놓기를 누르세요. 왼쪽 층 버튼으로 실내를 볼 수 있어요.</p>' +
      walkHelp +
      button('save', CloudCheck, '저장 정보', '저장 정보', 'soft wide') +
      (host ? '<br><br>' + button('members', Users, '우리 반 관리', '우리 반 관리', 'soft wide') : ''),
  )
}
const codeCard = () => '<p>내 복구 코드</p><strong class="code">' + safe(recovery) + '</strong>'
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
      button('close', null, '적었어요, 집 지으러 가기', '적어 뒀어요', 'go') +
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
    '스타일과 공간',
    '<div class="options">' +
      styles.map((name, i) => option(name, i, 'style', style)).join('') +
      '</div><p>공간별로 찾기</p><div class="options">' +
      rooms.map((name, i) => option(name, i, 'room', room)).join('') +
      '</div><div class="row">' +
      button('clear', null, '모두 초기화') +
      button('close', Check, '선택 완료', '선택 완료', 'primary') +
      '</div>',
  )
}
function preview() {
  const { item, x, z, r, c, index } = selection
  const h = structuredClone(own())
  if (item.room === -1) {
    const key = item.type === 'facade' && selection.upper ? 'upperFacade' : item.type
    if (key === 'facade' && h.plans && h.upperFacade == null && h.facade != null) {
      h.upperFacade = h.facade
      h.tint.upperFacade = h.tint.facade
    }
    h[key] = item.shelf ? item.i : item.style
    if (item.type === 'wall') {
      delete h.facade
      delete h.upperFacade
    }
    h.tint[key] = c
  } else {
    const p = part(item.id, x, z, r, c)
    if (h.plans && s.cut && s.level === 1) p.level = 1
    if (index !== undefined) h.parts[index] = p
    else h.parts.push(p)
  }
  s.preview = h
  render()
}
function choose(item, index) {
  const was = selection
  if (!variant) reset()
  tool = ''
  const upper = item.type === 'facade' && !!own().plans && (was?.upper ?? s.level === 1)
  s.cut = ['paper', 'floor'].includes(item.type) || (item.room >= 0 && item.room !== 5)
  if (!s.cut) s.level = 0
  const p = own().parts[index] ?? (variant ? was : null)
  selection = {
    item,
    upper,
    index: variant ? was.index : index,
    c: p?.c ?? null,
    x: p?.x ?? (s.cut ? 0 : -3.5),
    z: p?.z ?? (s.cut ? 0.45 : 3.5),
    r: p?.r ?? 0,
  }
  preview()
}
function browse(n) {
  if (n === 5) {
    s.cut = false
    s.level = 0
    s.pitch = 0.35
    s.yaw = 0.33
    s.zoom = 1
    style = -1
  }
  shelf = -1
  architecture = ''
  tab = n
  room = -1
  query = ''
  favorites = false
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
    case 'solo':
      disconnect()
      front = false
      changeMode(false)
      break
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
    case 'templates':
      modal(
        '시작 집 선택',
        '<p>현재 집을 바꿔요. 실행 취소로 이전 집을 되살릴 수 있어요.</p><div class="options">' +
          styles.map((label, i) => button('base:' + i, null, label)).join('') +
          '</div>' +
          button('empty', null, '실내와 정원 비우기', '실내와 정원 비우기', 'wide'),
      )
      break
    case 'empty':
    case 'base':
      dialog.close()
      changeMode(false)
      s.cut = id === 'empty'
      change(
        id === 'base'
          ? { ...(n === 1 ? modern() : starter(n)), open: own().open }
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
    case 'grid':
      s.grid = !s.grid
      render()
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
      s.cut = false
      s.level = 0
      render()
      break
    case 'design':
      dialog.close()
      reset()
      builder.use('pick')
      s.design = true
      s.cut = true
      s.grid = true
      s.zoom = 1
      render()
      break
    case 'finish':
      leaveDesign()
      reset()
      s.grid = false
      if (!own().plans) s.level = 0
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
    case 'out':
      s.fullMap = false
      s.zoom = Math.min(
        2.3,
        Math.max(s.aerial ? mapZoom() : 0.68, s.zoom * (id === 'in' ? 1.16 : 1 / 1.16)),
      )
      if (s.aerial) update()
      else game.draw(s)
      break
    case 'ccw':
    case 'cw':
      s.yaw += ((id === 'ccw' ? 1 : -1) * Math.PI) / 8
      game.draw(s)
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
      if (s.showcase) return showcase(near)
      if (s.aerial) {
        overview()
        break
      }
      s.zoom = 1
      s.pitch = s.walk ? -0.1 : 0.56
      s.yaw = s.walk ? 0 : 0.475
      game.draw(s)
      break
    case 'tab':
      browse(n)
      break
    case 'back':
      if (variant) {
        variant = false
        page = 0
        render()
      } else {
        style = -1
        browse(0)
      }
      break
    case 'next':
      page = (page + 1) % pages
      render()
      break
    case 'prev':
      page--
      render()
      break
    case 'outdoorMenu':
      modal(
        '외관 꾸미기',
        '<div class="options">' +
          ['현관 차양', '창문 어닝', '창가 장식', '벽등', '외장재', '외벽', '지붕', '창문', '현관문']
            .map((name, i) => button('outdoor:' + i, null, name))
            .join('') +
          '</div>',
      )
      break
    case 'outdoor': {
      dialog.close()
      browse(5)
      const index = [0, 4, 8, 12, 16, 32, 40, 48, 56][n]
      const perPage = innerWidth < 530 ? 4 : innerWidth < 760 ? 5 : innerWidth < 970 ? 6 : 8
      page = Math.floor(index / perPage)
      render()
      break
    }
    case 'shelves':
      modal(
        '품목별로 찾기',
        '<div class="options">' +
          shelfNames
            .map((name, i) => button('shelf:' + i, null, name, name, i === shelf ? 'on' : ''))
            .join('') +
          '</div><p>건축 부품</p><div class="options">' +
          ['외벽', '지붕', '창문', '현관문']
            .map((name, i) => button('architect:' + i, null, name))
            .join('') +
          '</div>',
      )
      break
    case 'shelf':
      dialog.close()
      style = -1
      browse(0)
      shelf = n
      render()
      break
    case 'architect':
      dialog.close()
      style = -1
      browse(1)
      architecture = ['wall', 'roof', 'window', 'door'][n]
      render()
      break
    case 'filter':
      filters()
      break
    case 'style':
      shelf = -1
      architecture = ''
      style = style === n ? -1 : n
      query = ''
      favorites = false
      page = 0
      reset()
      render()
      filters()
      break
    case 'room':
      shelf = -1
      architecture = ''
      room = room === n ? -1 : n
      query = ''
      favorites = false
      page = 0
      reset()
      render()
      filters()
      break
    case 'clear':
      style = -1
      browse(0)
      dialog.close()
      break
    case 'search':
      modal(
        '아이템 검색',
        '<form id="searchForm"><input name="term" placeholder="예) 소파, 기와, 벚나무" value="' +
          safe(query) +
          '" required maxlength="24"><button class="primary wide">찾기</button></form>',
      )
      break
    case 'favorites':
      browse(0)
      favorites = true
      render()
      break
    case 'heart': {
      const key = selection.item.id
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
      preview()
      break
    case 'turn':
      selection.r = (selection.r + 1) % 4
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
    case 'clad':
      selection.upper = !!n
      preview()
      break
    case 'strip': {
      const h = structuredClone(own())
      delete h[selection.item.type]
      delete h.tint[selection.item.type]
      change(h)
      break
    }
    case 'apply':
      if (
        s.preview?.plans?.[0].stair &&
        selection.item.room >= 0 &&
        stairPosition(s.preview.plans[0].stair, selection.x, selection.z).riding
      )
        return toast('계단을 비워 주세요')
      if (
        s.preview?.plans &&
        selection.item.room >= 0 &&
        s.level === 1 &&
        !onFloor(s.preview.plans[1], selection.x, selection.z)
      )
        return toast('2층 바닥 위를 눌러 주세요')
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
  dialog.close()
  if (e.target.id === 'searchForm') {
    browse(0)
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
  if (s.design) return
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
    if (hit !== undefined) index = hit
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
    selection.x = x
    selection.z = z
    preview()
  } else if (!selection && !tool) {
    const hit = game.pickObject(e.clientX, e.clientY, s.mine)
    if (hit !== undefined) choose(lookup[own().parts[hit].id], hit)
    else if (Math.abs(x) < (own().width ?? 6) / 2 + 0.1 && Math.abs(z) < (own().depth ?? 4.5) / 2 + 0.2)
      action('cut')
  }
}
canvas.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return
  canvas.setPointerCapture(e.pointerId)
  drag = {
    anchor: s.aerial ? game.point(e.clientX, e.clientY, 0) : null,
    x: e.clientX,
    y: e.clientY,
    building: s.design && builder.start(e),
    pitch: s.pitch,
    yaw: s.yaw,
    moved: false,
  }
  walkingTo = null
}
canvas.onpointermove = (e) => {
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
  if (s.aerial && drag.anchor) {
    const cursor = game.point(e.clientX, e.clientY, 0)
    if (!cursor) return
    s.pos = {
      x: Math.max(-42, Math.min(42, s.pos.x + drag.anchor.x - cursor.x)),
      z: Math.max(-3, Math.min(101, s.pos.z + drag.anchor.z - cursor.z)),
    }
    game.draw(s)
    return
  }
  {
    s.yaw = drag.yaw - dx * 0.008
    s.pitch = Math.min(
      1.32,
      Math.max(s.walk && !s.aerial && !s.showcase ? -1.24 : 0.12, drag.pitch + dy * 0.006),
    )
    game.draw(s)
  }
}
canvas.onpointerup = (e) => {
  if (!drag || !e.isPrimary) return
  if (drag.building) builder.finish(e, drag.moved)
  else if (!drag.moved) tap(e)
  else if (s.aerial) update()
  drag = null
}
canvas.onpointercancel = () => {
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
  game.draw(s)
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
    game.refresh(s)
  }
  game.draw(s)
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
  s.houses = demoHouses(read(saveKey, starter()))
  s.gifts = {}
  leaveDesign()
  front = true
  lobby.go('title')
  overview()
}
// Fill the village with what the room sent. A plot without an owner is an empty lot.
function settle(data) {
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
      if (unsaved) {
        s.houses[id] = keepInYard(unsaved)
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
      members = data.list
      desk = { mode: data.mode, locked: data.locked }
      if (!deskAsked && !$('.invite')) return
      deskAsked = false
      if (host) lobby.memberList(members, s.mine)
      else lobby.classroom({ ...desk, code, link: location.origin + '/?room=' + code, list: members })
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
