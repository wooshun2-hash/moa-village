// The catalog tabs and the smaller shelves under each of them.
const kindIn =
  (type, kinds, extras = []) =>
  (a) =>
    (a.type === type && kinds.includes(a.kind)) || (a.type === 'extra' && extras.includes(a.kind))
const typed =
  (...types) =>
  (a) =>
    types.includes(a.type)
const span = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
export const tabs = ['찜', '짓기', '가구', '마당', '소품', '꾸미기']
export const sections = {
  1: [
    ['방', typed()],
    ['창문', typed('window')],
    ['문', typed('door')],
    ['계단', typed()],
    ['지붕', typed('roof')],
  ],
  5: [
    ['벽지', typed('paper')],
    ['바닥', typed('floor')],
    ['천장', typed('ceiling')],
    ['외벽', typed('wall', 'facade')],
    ['현관 지붕', typed('porch')],
    ['창문 차양', typed('awning')],
    ['창가 화단', typed('ledge')],
    ['벽등', typed('lantern')],
    ['옥상 난간', typed('rail')],
  ],
  2: [
    ['소파·의자', kindIn('furniture', [0, 1, 4, 9, 10, 22], [16, 17, 25, 31])],
    ['침대', kindIn('furniture', [5, 21], [27])],
    ['책상·식탁', kindIn('furniture', [2, 3, 8, 11, 23], [24, 30])],
    ['책장·옷장', kindIn('furniture', [6, 7, 15], [19, 20, 21, 26, 28])],
    ['주방', kindIn('furniture', [12, 13, 14])],
    ['욕실', kindIn('furniture', [16, 17, 18, 19])],
    ['한옥 가구', kindIn('furniture', [], span(280, 287))],
    ['TV·거울', kindIn('furniture', [20], [18, 22, 23, 29])],
  ],
  3: [
    ['나무', kindIn('garden', [0, 1], [145])],
    ['꽃·식물', kindIn('garden', [2, 12, 13], [144, ...span(146, 152)])],
    ['울타리·길', kindIn('garden', [3, 4, 5, 11, 14])],
    ['연못·쉼터', kindIn('garden', [6, 7, 10, 15], [142, 143, 154, 155])],
    ['한옥 마당', kindIn('garden', [], span(272, 279))],
    ['놀이·운동', kindIn('garden', [], [...span(128, 141)])],
    ['마당 소품', kindIn('garden', [8, 9], [153, 156, 157, 158, 159])],
  ],
  4: [
    ['조명', kindIn('decor', [0], span(80, 95))],
    ['러그·쿠션', kindIn('decor', [2, 4])],
    ['화분·장식', kindIn('decor', [1, 3, 6, 7, 8, 9], [172, 173])],
    ['전자기기', kindIn('decor', [11], span(0, 15))],
    ['공부', kindIn('decor', [10], span(64, 79))],
    ['그릇·요리', kindIn('decor', [], span(32, 63))],
    ['생활', kindIn('decor', [], [...span(96, 111), 174, 175])],
    ['음악·놀이', kindIn('decor', [], span(112, 127))],
    ['인형·취미', kindIn('decor', [5], span(160, 171))],
  ],
}
// The tab and the place on it of the shelf with this name.
export function shelfAt(name) {
  for (const [tab, list] of Object.entries(sections)) {
    const i = list.findIndex(([n]) => n === name)
    if (i >= 0) return [Number(tab), i]
  }
}
// The shelf an item lies on.
export const shelfOf = (item) =>
  Object.values(sections)
    .flat()
    .find(([, has]) => has(item))[0]
