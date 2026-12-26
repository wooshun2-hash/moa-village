import { additions } from './collection.js'
export const styles = ['유럽풍', '모던', '슬레이트', '기와', '초가', '숲속 목조', '열대', '동화']
export const categories = ['추천', '건축', '지붕', '창문', '문', '가구', '정원', '소품']
export const types = ['pick', 'wall', 'roof', 'window', 'door', 'furniture', 'garden', 'decor']
export const colors = [
  '#fff1ce',
  '#e56d4f',
  '#ffbc48',
  '#7eae57',
  '#38b7a3',
  '#6d99ca',
  '#ba88bf',
  '#a16b47',
  '#485365',
]
const names = {
  wall: '크림 회벽|모던 콘크리트|블록 외벽|한옥 기둥벽|황토 벽|통나무 벽|하늘 판자벽|딸기 벽돌',
  roof: '빨간 박공지붕|옥상 테라스|파란 슬레이트|한식 기와|볏짚 초가|숲속 삼각지붕|야자 지붕|요정 지붕',
  window: '덧창 창문|모던 통창|미닫이창|격자 창호|나무 살창|오두막 창|루버 창|둥근 창',
  door: '아치 현관문|유리문|대문|전통 문살문|시골 나무문|오두막 문|베란다 문|요정 문',
  furniture:
    '소파|안락의자|책상|밥상|의자|침대|책장|옷장|식탁|벤치|스툴|협탁|냉장고|싱크대|가스레인지|찬장|욕조|세면대|변기|세탁기|텔레비전|벙커 침대|선베드|화장대',
  garden: '나무|관목|화단|울타리|돌담|대문|연못|분수|가로등|우편함|파라솔|디딤돌|텃밭|버섯|바위|정자',
  decor: '스탠드|화분|러그|꽃병|쿠션|장난감 곰|수납 바구니|화로|시계|어항|책 더미|스피커',
}
export const rooms = ['거실', '침실', '공부방', '주방', '욕실', '야외']
const locations = {
  furniture: [0, 0, 2, 0, 2, 1, 2, 1, 3, 5, 0, 1, 3, 3, 3, 3, 4, 4, 4, 4, 0, 1, 5, 1],
  decor: [1, 0, 0, 3, 1, 1, 4, 0, 2, 0, 2, 0],
}
export const items = Object.entries(names).flatMap(([type, list]) => {
  const names = list.split('|')
  return Array.from({ length: types.indexOf(type) < 5 ? 8 : names.length * 8 }, (_, i) => {
    const style = i % 8,
      kind = Math.floor(i / 8)
    const name =
      type === 'garden' && kind === 0
        ? ['사과나무', '느티나무', '소나무', '벚나무', '단풍나무', '전나무', '야자수', '꽃나무'][style]
        : names[types.indexOf(type) < 5 ? i : kind]
    return {
      type,
      name,
      kind,
      i,
      style,
      id: type + i,
      room: locations[type]?.[kind] ?? (type === 'garden' ? 5 : -1),
    }
  })
})
items.push(...additions)
export const lookup = Object.fromEntries(items.map((item, index) => [item.id, { ...item, index }]))
export const part = (id, x, z, r = 0, c = null) => ({ id, x, z, r, c })
export function starter(style = 0) {
  return {
    style,
    wall: style,
    roof: style,
    door: style,
    window: style,
    tint: {},
    open: true,
    parts: style === 3 || style === 4 ? koreanParts(style) : plainParts(),
    walls: [],
  }
}
const plainParts = () => [
  part('furniture0', -1.5, -1.4),
  part('decor16', -1.5, 0, 0, '#e2846a'),
  part('furniture24', -1.5, 0, 0, '#ac6636'),
  part('furniture40', 1.8, -1, 0, '#54a99e'),
  part('decor0', -0.15, -1.6),
  part('decor8', 2, 1.45),
  part('decor41', 2, -0.62),
  part('garden16', -2, 2.92),
  part('garden16', 2, 2.92),
  ...yard,
  ...[-4.5, -2.72, 2.72, 4.5].map((x) => part('garden24', x, 4.6)),
]
const yard = [
  part('garden3', -4.76, 0.6),
  part('garden8', -4.1, 1.5),
  part('garden5', 4.7, -1.8),
  part('garden17', 3.5, 3.35),
  part('garden0', 4.94, 0.75),
]
// A low table with cushions, bedding on the floor, a chest and a folding screen. Outside, jars and
// a tiled wall, or a plain fence for the thatched house.
const koreanParts = (style) => [
  part('extra285', -1.5, -1.95),
  part('extra280', -1.5, -0.45),
  part('extra281', -1.5, -1.3),
  part('extra281', -1.5, 0.4),
  part('extra282', 1.9, -0.95),
  part('extra283', 0.35, -1.85),
  part('extra286', 0.35, -1.85),
  part('extra287', -2.55, 1.6),
  part('extra284', 2.55, 1.1, 3),
  part('extra274', -2, 3.12),
  part('garden16', 2, 2.92),
  ...yard,
  ...[-4.5, -2.72, 2.72, 4.5].map((x) => part(style === 3 ? 'extra276' : 'garden28', x, 4.6)),
]
export const plotNames = ['햇살', '구름', '노을', '바람', '꽃잎', '별빛']
export const plots = Array.from({ length: 30 }, (_, i) => {
  const row = Math.floor(i / 5),
    col = i % 5
  return {
    x: (col - 2) * 22 + 3 * Math.sin(row * 2),
    z: row * 22 + 1.7 * Math.sin(col * 1.45 + row * 2),
    name: plotNames[row] + '길 ' + (col + 1) + '번',
  }
})
export const home = 2
