import { createBuilder, hints } from './builder.js'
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
  peers = {},
  code = '',
  nickname = '',
  recovery = '',
  host = false,
  members = [],
  joining = null,
  socket,
  online = false,
  seq = 0
let history = [],
  future = [],
  saved = read('favorites', []),
  sound = read('sound', true),
  audio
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
    '<button data-do="' +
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
function chime(freq = 510) {
  if (!sound || !window.AudioContext) return
  audio ??= new AudioContext()
  const osc = audio.createOscillator(),
    gain = audio.createGain()
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0.038, audio.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.13)
  osc.connect(gain).connect(audio.destination)
  osc.start()
  osc.stop(audio.currentTime + 0.14)
}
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
  chime(720)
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
    if (online) send({ type: 'move', x: plots[s.mine].x, z: plots[s.mine].z + 3.5 })
    render()
  }
}
function titleFor(i) {
  if (i === s.mine) return demo && s.houses[i].wall === 1 ? '모던 하우스' : '내 집'
  if (names[i]) return names[i] + '의 집'
  return code ? '빈집' : styles[s.houses[i].wall] + ' 집'
}
function mapZoom() {
  const aspect = innerWidth / innerHeight
  return Math.max(33, 40 / aspect) / Math.max(124, 108 / aspect)
}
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
  s.yaw = full ? 0 : 0.24
  s.pos = full ? { x: 0, z: 46 } : { x: 0, z: 10 }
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
  s.pos = { x: plots[i].x - 0.3, z: plots[i].z + 8.15 }
  s.yaw = -0.035
  s.pitch = 0.117
  s.zoom = 1
  walkingTo = null
  sendPosition()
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
  sendPosition()
  render()
}
function enter() {
  if (s.aerial) return visit(s.mine)
  if (s.inside !== null) return visit(s.inside)
  if (!canVisit(near)) return toast('아직 열리지 않은 집이에요')
  s.showcase = false
  if (s.houses[near].plans) return goToFloor(near, 0)
  s.pos = { x: plots[near].x, z: plots[near].z + (s.houses[near].depth ?? 4.5) / 2 - 0.4 }
  s.inside = near
  s.yaw = 0
  s.pitch = -0.21
  s.zoom = 0.85
  walkingTo = null
  sendPosition()
  render()
}
const canVisit = (i) => i === s.mine || ((!code || !!names[i]) && s.houses[i].open)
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
  const brand =
    '<button id="brand" class="float" data-do="join"><img alt="" src="/house.png"><h1>모아마을</h1><span class="group"><i class="dot"></i>' +
    (code ? safe(code) : demo ? '샘플 마을' : '혼자 놀기') +
    svg(ChevronDown) +
    '</span></button>'
  const mode =
    '<div class="float modes">' +
    button('build', Hammer, '집 짓기', '집 짓기', s.walk ? '' : 'on') +
    button('walk', Footprints, '마을 산책', '마을 산책', s.walk ? 'on' : '') +
    '</div>'
  const utils =
    '<div class="utilities">' +
    button(
      'save',
      CloudCheck,
      '<span id="status">' + saveStatus + '</span>',
      '저장 정보',
      'float save',
    ) +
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
      button('visit', House, '내 집으로', '내 집으로', 'primary') +
      '</div>'
    : s.showcase
      ? '<div class="walkbar float">' +
        button('map', MapIcon, '마을 지도') +
        button('street', Footprints, '집 앞으로') +
        button('enter', DoorOpen, '집 안으로', '집 방문', 'primary', !canVisit(near)) +
        '</div>'
      : '<div class="walkbar float">' +
        button('map', MapIcon, '마을 지도') +
        button(
          'enter',
          DoorOpen,
          s.inside !== null ? '밖으로' : canVisit(near) ? '집에 들어가기' : '닫힌 집',
          '집 방문',
          'primary',
          !canVisit(near),
        ) +
        (s.inside === null ? button('showcase', Camera, '외관') : button('visit', House, '내 집')) +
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
function render() {
  $('main').innerHTML = markup()
  if (variant || query || favorites || room >= 0 || tab > 0)
    $('.tabs .on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  update()
}
function modal(title, content) {
  dialog.innerHTML =
    '<header class="row"><h2>' + title + '</h2>' + button('close', X, '', '닫기') + '</header>' + content
  if (!dialog.open) dialog.showModal()
  activeKeys.clear()
}
function settings() {
  modal(
    '마을 설정',
    button(
      'join',
      Users,
      code ? '우리 반 · ' + safe(code) : '우리 반 입장',
      '우리 반 입장',
      'soft wide',
    ) +
      '<div class="row">친구에게 집 공개' +
      button(
        'open',
        DoorOpen,
        own().open ? '구경 오세요' : '비공개',
        '방문 허용',
        own().open ? 'on' : 'soft',
      ) +
      '</div>' +
      '<div class="row">내 집 바꾸기' +
      button('templates', HousePlus, '시작 집 선택', '시작 집 선택', 'soft') +
      '</div>' +
      '<p><b>집 짓기</b><br>부품을 골라 색과 모양을 바꿔 봐요. 가구는 바닥을 눌러 위치를 정하고 놓기를 누르세요. 왼쪽 층 버튼으로 실내를 볼 수 있어요.</p>' +
      '<p><b>마을 산책</b><br>화면을 끌어 둘러보고 방향키나 WASD로 걸어요. 지도에서 친구 집을 고르면 현관 앞으로 이동해요.</p>' +
      button('save', CloudCheck, '저장 정보', '저장 정보', 'soft wide') +
      (host ? '<br><br>' + button('members', Users, '우리 반 관리', '우리 반 관리', 'soft wide') : ''),
  )
}
const codeCard = () => '<p>내 복구 코드</p><strong class="code">' + safe(recovery) + '</strong>'
function welcome() {
  modal(
    '우리 반 마을에 왔어요',
    codeCard() +
      '<p>다른 기기에서 내 집을 열 때 별명과 함께 써요. 공책에 적고 친구에게는 알려주지 마세요.</p>' +
      (host
        ? '<p>이 마을을 처음 만들어서 관리자가 됐어요. 설정의 <b>우리 반 관리</b>에서 친구들의 복구 코드를 보고 자리를 비울 수 있어요.</p>'
        : '') +
      button('close', Check, '적어 뒀어요', '적어 뒀어요', 'primary wide'),
  )
}
function recoverForm(roomCode, name, message = '') {
  joining = { roomCode, name }
  modal(
    '내 집 찾기',
    '<p>' +
      (message ||
        '이 마을에 ‘' + safe(name) + '’의 집이 이미 있어요. 내 집이면 복구 코드를 입력하세요.') +
      '</p><form id="recoverForm"><label>복구 코드<input name="recover" required maxlength="6" minlength="6" autocomplete="off" autocapitalize="characters" placeholder="6자리"></label><p>코드를 모르면 마을을 만든 사람(선생님)에게 물어보세요.</p><button class="wide primary">내 집 열기</button></form><br>' +
      button('join', null, '다른 별명 쓰기', '다른 별명 쓰기', 'soft wide'),
  )
}
function memberList() {
  modal(
    '우리 반 관리',
    '<p>복구 코드를 잊은 친구에게 알려주세요. 이 화면은 친구들에게 보이지 않게 해 주세요.</p>' +
      members
        .map(
          (m) =>
            '<div class="row member"><span><i class="dot ' +
            (m.online ? '' : 'off') +
            '"></i>' +
            safe(m.name) +
            '</span><b>' +
            safe(m.code) +
            '</b>' +
            (m.id === s.mine
              ? '<span>관리자</span>'
              : button('evict:' + m.id, Trash2, '비우기', m.name + '의 자리 비우기', 'soft')) +
            '</div>',
        )
        .join(''),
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
            i === s.mine ? 'on' : '',
            !canVisit(i),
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
function joinForm() {
  modal(
    '우리 반 마을',
    button(
      'demo',
      HousePlus,
      demo ? '내 마을로 돌아가기' : '모던 하우스 샘플 마을',
      '샘플 마을',
      'soft wide',
    ) +
      (planDemo
        ? ''
        : '<div class="row">' +
          button('demoPlan', Layers, '2층 집 샘플', '2층 집 샘플', 'soft wide') +
          '</div>') +
      '<br><form id="joinForm"><label>방 코드<input name="code" required minlength="4" maxlength="10" pattern="[a-zA-Z0-9]{4,10}" placeholder="영문·숫자 4~10자" value="' +
      safe(code) +
      '"></label><label>별명<input name="name" required maxlength="10" placeholder="친구들이 알아볼 이름" value="' +
      safe(nickname) +
      '"></label><p>같은 방 코드를 입력하면 한 마을에서 만나요. 처음 쓰는 코드는 새 마을이 되고, 만든 사람이 관리자가 돼요. 선생님이 먼저 입장하세요.</p><button class="wide primary">마을 입장</button></form>' +
      (code ? button('solo', null, '혼자 놀기로 돌아가기', '혼자 놀기', 'wide') : ''),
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
    case 'join':
      joinForm()
      break
    case 'solo':
      localStorage.removeItem('moa:room')
      location.reload()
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
          button('join', Users, '우리 반 마을', '우리 반 마을', 'primary wide'),
      )
      break
    case 'members':
      if (!online) toast('다시 연결된 뒤에 열어 주세요')
      else send({ type: 'members' })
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
      else send({ type: 'evict', id: n, name: members.find((m) => m.id === n).name })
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
      sendPosition()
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
      break
    case 'redo':
      historyStep(future, history)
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
document.addEventListener('click', (e) => {
  const key = e.target.closest('[data-do]')?.dataset.do
  if (!key) return
  action(...key.split(':'))
  if (!key.startsWith('step')) chime()
})
dialog.addEventListener('submit', (e) => {
  e.preventDefault()
  const data = new FormData(e.target)
  dialog.close()
  if (e.target.id === 'searchForm') {
    browse(0)
    query = data.get('term').trim()
    render()
  } else if (e.target.id === 'recoverForm') {
    connect(joining.roomCode, joining.name, { recover: data.get('recover') })
  } else {
    const name = data.get('name').trim()
    if (name) enterRoom(data.get('code').toUpperCase(), name)
  }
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
  if (dialog.open) return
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
onresize = () => {
  game.resize()
  if (s.aerial && s.fullMap) s.zoom = mapZoom()
  render()
}
let last = 0,
  refreshAt = { x: 0, z: 0 },
  lastSend = 0
function step(now) {
  requestAnimationFrame(step)
  game.draw(s)
  const distance = Math.min(0.14, (now - last) * 0.004)
  last = now
  if (!s.walk || s.aerial || s.showcase || dialog.open || (!activeKeys.size && !walkingTo)) return
  const has = (a, b) => Number(activeKeys.has(a) || activeKeys.has(b))
  const right = has('d', 'arrowright') - has('a', 'arrowleft'),
    front = has('w', 'arrowup') - has('s', 'arrowdown')
  const { pos, yaw, inside } = s
  let dx = right * Math.cos(yaw) - front * Math.sin(yaw),
    dz = -right * Math.sin(yaw) - front * Math.cos(yaw)
  if (walkingTo) {
    dx = walkingTo.x - pos.x
    dz = walkingTo.z - pos.z
  }
  const len = Math.hypot(dx, dz)
  if (len < 0.16) {
    walkingTo = null
    return
  }
  const x = pos.x + (dx * distance) / len,
    z = pos.z + (dz * distance) / len
  if (inside !== null) {
    const X = x - plots[inside].x,
      Z = z - plots[inside].z
    const plans = s.houses[inside].plans
    if (plans) {
      const stairs = plans[0].stair
      const nextLevel = stairs
        ? stairRoute(stairs, s.level, pos.x - plots[inside].x, pos.z - plots[inside].z, X, Z)
        : s.level
      if (nextLevel === null) {
        walkingTo = null
        return
      }
      const plan = plans[nextLevel]
      if (blocked(plan, X, Z)) {
        walkingTo = null
        return
      }
      if (!onFloor(plan, X, Z)) {
        if (
          s.level === 0 &&
          layout(plan).segments.some((w) => w.type === 'door' && w.normal && touches(w, X, Z, 0.21))
        )
          visit(inside)
        walkingTo = null
        return
      }
      if (nextLevel !== s.level) {
        s.level = nextLevel
        render()
      }
    } else {
      const halfDepth = (s.houses[inside].depth ?? 4.5) / 2
      if (Z > halfDepth - 0.2 && Math.abs(X) < 0.74) {
        visit(inside)
        return
      }
      if (
        Math.abs(X) > (s.houses[inside].width ?? 6) / 2 - 0.23 ||
        Math.abs(Z) > halfDepth - 0.17 ||
        s.houses[inside].walls.some((w) => hitWall(X, Z, w))
      ) {
        walkingTo = null
        return
      }
    }
  } else {
    let min = Infinity,
      next = 0
    for (const [i, p] of plots.entries()) {
      const d = Math.hypot(p.x - x, p.z + 2.4 - z)
      if (d < min) {
        min = d
        next = i
      }
      const ground = s.houses[i].plans?.[0]
      if (ground) {
        const X = x - p.x,
          Z = z - p.z
        if (Math.abs(X) > 5.3 || Math.abs(Z) > 4.3) continue
        if (blocked(ground, X, Z) || onFloor(ground, X, Z)) {
          walkingTo = null
          return
        }
        if (
          canVisit(i) &&
          layout(ground).segments.some((w) => w.type === 'door' && w.normal && touches(w, X, Z, 0.2))
        ) {
          near = i
          enter()
          return
        }
        continue
      }
      if (
        Math.abs(x - p.x) < (s.houses[i].width ?? 6) / 2 + 0.2 &&
        Math.abs(z - p.z) < (s.houses[i].depth ?? 4.5) / 2 + 0.34
      ) {
        walkingTo = null
        if (Math.abs(p.x - x) < 0.72 && z > p.z && canVisit(i)) {
          near = i
          enter()
        }
        return
      }
    }
    if (next !== near) {
      near = next
      render()
    }
    if (x < -46 || x > 46 || z < -6 || z > 101) {
      walkingTo = null
      return
    }
  }
  s.pos = { x, z }
  if (Math.hypot(refreshAt.x - x, refreshAt.z - z) > 4) {
    refreshAt = s.pos
    game.refresh(s)
  }
  game.draw(s)
  if (now - lastSend > 105) {
    sendPosition()
    lastSend = now
  }
}
function send(data) {
  if (socket?.readyState === 1) socket.send(JSON.stringify(data))
}
function sendPosition() {
  if (online) send({ type: 'move', ...s.pos, level: s.inside !== null ? s.level : 0 })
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
  const from = roomCode === code ? nickname : read(seat('key', roomCode), null) ? '' : null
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
// from: take over the seat this device holds under another nickname. recover: a code typed by the child.
function connect(roomCode, name, { from, recover } = {}) {
  if (socket) {
    socket.onclose = null
    socket.close()
  }
  online = false
  const token = read(
    seat('key', roomCode, from ?? name),
    Array.from(crypto.getRandomValues(new Uint8Array(18)), (n) => n.toString(16).padStart(2, '0')).join(
      '',
    ),
  )
  if (from === undefined) store(seat('key', roomCode, name), token)
  const ws = new WebSocket(
    (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/room/' + roomCode,
  )
  socket = ws
  ws.onopen = () => send({ name, token, recover })
  ws.onmessage = (e) => {
    if (socket !== ws) return
    const data = JSON.parse(e.data)
    const { id, type } = data
    if (type === 'ready') {
      code = roomCode
      nickname = name
      s.mine = id
      online = true
      recovery = data.recovery
      host = data.host
      store(seat('key', code, name), data.token)
      const unsaved = read(seat('pending', code, from ?? name), null)
      if (from !== undefined) for (const kind of ['key', 'pending']) forget(seat(kind, code, from))
      from = recover = undefined
      store('room', { code, name })
      for (const key of Object.keys(peers)) game.person(+key, null)
      names = {}
      peers = {}
      s.houses = plots.map((_, i) => starter(i % 8))
      for (const p of data.plots) {
        names[p.id] = p.name
        s.houses[p.id] = p.house
      }
      for (const p of data.others)
        if (p.x !== undefined) {
          peers[p.id] = p
          game.person(p.id, p)
        }
      history = []
      future = []
      saveStatus = '저장됨'
      if (unsaved) {
        s.houses[id] = keepInYard(unsaved)
        sync()
      }
      changeMode(false)

      toast(code + ' 마을에 입장했어요')
      if (data.fresh) welcome()
    } else if (type === 'members') {
      members = data.list
      memberList()
    } else if (type === 'move') {
      peers[id] = data
      game.person(id, data)
    } else if (type === 'left') {
      delete peers[id]
      game.person(id, null)
      game.draw(s)
    } else if (type === 'update' || type === 'cleared') {
      const before = markup()
      if (type === 'update') {
        names[id] = data.name
        s.houses[id] = data.house
      } else {
        delete names[id]
        delete peers[id]
        game.person(id, null)
        s.houses[id] = starter(id % 8)
      }
      if (s.inside === id && type === 'cleared') visit(id)
      else if (s.inside === id && (!data.house.open || (s.level && !data.house.plans?.[1].edges.length)))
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
    online = false
    if (e.code >= 4000) {
      const message =
        {
          4001: '이 마을은 30명이 모두 입장했어요. 관리자에게 자리를 비워 달라고 해 주세요',
          4002: '다른 별명을 사용해 주세요',
          4003: '다른 창에서 접속했어요',
          4005: '관리자가 내 자리를 비웠어요',
          4006: '복구 코드가 달라요',
          4007: '복구 코드를 너무 많이 틀렸어요. 1분 뒤에 다시 해 주세요',
        }[e.code] || '입장 정보를 확인해 주세요'
      toast(message)
      if (e.code === 4002 && from === undefined) recoverForm(roomCode, name)
      if (e.code === 4006 || e.code === 4007) recoverForm(roomCode, name, message + '.')
      if (code && (roomCode !== code || name !== nickname)) {
        connect(code, nickname)
        return
      }
      forget('room')
      if (code) {
        code = ''
        host = false
        s.mine = home
        s.houses[home] = read('home', starter())
        changeMode(false)
      }
      return
    }
    saveStatus = '다시 연결 중'
    render()
    setTimeout(() => {
      if (socket === ws) connect(roomCode, name, { from, recover })
    }, 2500)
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
} else render()
if (planDemo && route.get('view') === 'design') action('design')
requestAnimationFrame(step)
const previous = read('room', null)
if (previous) claimOldSeat(previous.code, previous.name)
if (previous && !demo) connect(previous.code, previous.name)
