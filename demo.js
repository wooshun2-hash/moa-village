import { part, starter, home } from './catalog.js'
import { extra } from './collection.js'
import { blank } from './plan.js'

// A plot with nothing on it yet. Roof, railings and trims come only when they are chosen.
export const vacant = () => ({
  ...starter(0),
  parts: [],
  plans: [blank(), blank()],
  roofless: true,
  // Blocks and screed, until something is put on them.
  raw: true,
  rail: 2,
  window: 2,
  bare: true,
})

export function modern() {
  const house = starter(1)
  return {
    ...house,
    porch: 0,
    awning: 6,
    ledge: 9,
    lantern: 12,
    width: 7.5,
    depth: 5.5,
    paper: 2,
    floor: 0,
    facade: 0,
    parts: [
      part('furniture1', -2.04, -1.9, 0, '#138679'),
      part('decor17', -2.02, -0.5, 0, '#f7ddac'),
      part('furniture24', -2.05, -0.54, 0, '#a96c41'),
      extra('머그잔', -1.83, -0.48),
      extra('수정등', -2.44, -0.52),
      extra('소철', -3.11, -1.89),
      extra('원형 펜던트', -2.03, -0.94),
      extra('ㄱ자 소파', -2.18, 1.76, 2, '#f4c672'),
      part('furniture17', 1.86, -1.95, 0, '#be844f'),
      extra('컴퓨터 본체', 2.43, -2.02),
      extra('모니터', 1.76, -2.11),
      extra('키보드', 1.79, -1.77),
      extra('마우스', 2.16, -1.76),
      extra('연필꽂이', 1.24, -1.62),
      extra('게이밍 의자', 2.32, -0.96, 2, '#e8875f'),
      part('furniture48', 3.23, -1.34, 3),
      extra('지구본', 1.29, -1.98),
      extra('세 줄 식탁등', 1.84, -1.65),
      extra('전신 거울', 3.34, 0.27, 3),
      extra('소철', -0.36, -1.51),
      extra('빈백', 2.48, 1.64, 0, '#f29572'),
      part('decor16', 2.33, 1.57, 0, '#e0efe7'),
      extra('콘솔 수납대', -0.15, -2.34),
      extra('수영장', -3.29, 4.34),
      part('garden80', -5.15, 3.52),
      part('garden5', -5.24, 0.42),
      part('garden3', -4.96, -2.61),
      part('garden6', 5.24, 1.44),
      extra('소철', -1.15, 3.33),
      extra('소철', 1.16, 3.33),
      extra('대나무', 4.43, -2.34, 1),
      part('garden73', 1.56, 4.58),
      part('garden8', 4.11, 3.44),
      part('garden8', 3.19, 3.64),
      part('garden8', 2.51, 3.37),
      part('garden32', 2.91, 4.59),
      part('garden32', 4.63, 4.59),
    ],
  }
}
const gardenThemes = [
  ['그네', '야생화 덩굴문'],
  ['수영장', '바비큐 그릴'],
  ['농구 골대', '자전거'],
  ['우물', '대나무'],
  ['모닥불', '물뿌리개'],
  ['텐트', '바비큐 그릴'],
  ['해먹', '소철'],
  ['풍차', '강아지 집'],
]
const features = [
  '그랜드 피아노',
  '전자 피아노',
  '오락기',
  '다리미판',
  '칠판',
  '드럼 세트',
  '캣타워',
  '블록 성',
]
export function neighbor(index) {
  const style = [3, 7, 1, 0, 2, 4, 6, 5][index % 8]
  if (style === 1) return modern()
  const h = starter(style)
  h.porch = [1, 0, 2, 3, 2, 1, 2, 1][style]
  h.lantern = [15, 12, 14, 13, 14, 15, 14, 15][style]
  if ([0, 2, 7].includes(style)) h.awning = style === 2 ? 5 : 4
  if (style === 7) h.tint.awning = '#ab6999'
  if ([2, 3, 4, 5, 7].includes(style)) h.ledge = [8, 9, 8, 11, 9, 8, 9, 8][style]
  const [left, right] = gardenThemes[style]
  h.floor = [6, 2, 11, 9, 0, 0, 15, 1][style]
  h.paper = [6, 2, 7, 15, 12, 3, 14, 5][style]
  h.parts = h.parts.filter((p) => p.z < 3.1 && p.x < 1 && p.id !== 'garden3')
  h.parts.push(
    extra(features[style], 1.66, -0.94),
    extra(left, -4.72, 1.4),
    extra(right, 4.44, 1.7),
    part('garden' + style, 4.72, -2.14),
    part('garden' + (24 + style), -2.2, 4.6),
    part('garden' + (24 + style), 2.2, 4.6),
    extra('오리 인형', 1.26, 1.08),
  )
  if (index === 3) {
    h.facade = 11
    h.tint.roof = '#df693d'
  }
  if (index >= 8) {
    h.tint.door = ['#3d7857', '#df6347', '#be8045', '#599da4'][index % 4]
    h.parts.push(extra('수레', -3.21, 3.09))
  }
  h.width = 5.5 + (index % 4) * 0.5
  return h
}
export function demoHouses(saved) {
  return Array.from({ length: 30 }, (_, i) => (i === home ? saved : neighbor(i)))
}
