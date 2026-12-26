import { ArrowDown, ArrowUp, Check, ChevronLeft, ChevronRight, ImagePlus, Lock, Plus } from 'lucide'
import { createElement, Hammer, Minimize, SkipForward, Trash2, Undo2, X } from 'lucide'

export const mostSlides = 20
// The slides every village starts with. A teacher can change them all.
export const readyDeck = () => [
  {
    title: '우리 반 마을에 내 집을 지어요',
    body: '오늘은 내가 건축가! 세상에 하나뿐인 집을 설계하고 지어 봐요.',
    art: 'home',
  },
  { title: '어떤 집을 지을까요?', body: '생각한 것을 활동지 1쪽에 적어 보세요.', art: 'ask' },
  { title: '활동지에 먼저 그려 봐요', body: '활동지 3쪽에는 마당까지 한눈에 그려요.', art: 'views' },
  { title: '이 순서로 지어요', body: '활동지를 옆에 두고 하나씩 따라 해요.', art: 'steps' },
  { title: '다 지으면 제출해요', body: '구경 시간이 되면 선물상자가 한꺼번에 열려요!', art: 'finish' },
]
// The pictures that come with them: file, name and a word more.
const art = {
  ask: [
    ['dog', '누가 살까요?', '우리 가족, 할머니, 강아지'],
    ['books', '무엇을 할까요?', '책 읽기, 놀기, 요리하기'],
    ['stars', '특징은 뭘까요?', '별 보는 옥상, 큰 창문'],
  ],
  views: [
    ['plan', '위에서 본 모습', '지붕을 열고 내려다봐요'],
    ['front', '앞에서 본 모습', '길에서 바라봐요'],
    ['right', '오른쪽에서 본 모습', '집 오른쪽에 서서 봐요'],
  ],
  steps: [
    ['step1', '방 그리기', '바닥을 쭉 끌어요'],
    ['step2', '문과 창문', '벽에 붙여요'],
    ['step3', '지붕과 외벽', '재료와 색을 골라요'],
    ['step4', '가구와 마당', '예쁘게 꾸며요'],
  ],
  finish: [
    ['step4', '제출 누르기', '오른쪽 위에 있어요'],
    ['gift', '잠깐 기다리기', '친구에게는 비밀이에요'],
    ['street', '다 함께 구경하기', '서로의 집에 놀러 가요'],
  ],
}
const inOrder = ['steps', 'finish']
const leaf = (x, y, turn) =>
  '<path class="leaf" transform="translate(' +
  x +
  ' ' +
  y +
  ') rotate(' +
  turn +
  ') scale(.42)" d="M0 0C-7-3-9-12-3-20-1-15 0-15 1-20 8-13 7-3 0 0Z"/>'
const eaves =
  '<svg class="leaves" viewBox="0 0 300 26" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H300V19' +
  'q-6 6-12 0'.repeat(25) +
  'Z"/>' +
  [14, 47, 83, 118, 152, 190, 226, 262, 288]
    .map((x, i) => leaf(x, i % 2 ? 9 : 16, (i * 67) % 360))
    .join('') +
  '</svg>'
const thing = (name) => '<img class="thing ' + name + '" alt="" src="/slides/' + name + '.webp">'
const meadow =
  '<svg class="hills" viewBox="0 0 297 16" preserveAspectRatio="none" aria-hidden="true"><path class="far" d="M0 7C30 1 58 9 92 6S150 0 188 5s70 3 109-2V16H0Z"/><path d="M0 11c34-5 66 2 104-1s78-4 116 0 55 1 77-2v8H0Z"/></svg>' +
  ['cherry', 'flowers', 'sunflower', 'mushroom', 'apple'].map(thing).join('')

// One slide. Its letters are measured by the slide itself, so that a small one looks like a big one.
export function slideHtml(slide, { safe, picture }) {
  const lines = slide.body.split('\n').filter((line) => line.trim())
  const cover = !slide.pic && slide.art === 'home'
  const cards = slide.pic ? null : art[slide.art]
  const source = slide.pic && picture(slide.pic)
  const numbered = inOrder.includes(slide.art)
  const words = lines.length
    ? '<div class="words' +
      (lines.length > 1 ? ' list' : '') +
      (slide.body.length > 130 || lines.length > 4 ? ' small' : '') +
      '">' +
      lines.map((line) => '<p style="--long:' + breadth(line) + '">' + safe(line) + '</p>').join('') +
      '</div>'
    : ''
  const show = cards
    ? '<div class="arts">' +
      cards
        .map(
          ([file, name, more], i) =>
            '<figure><h3>' +
            (numbered ? '<b>' + (i + 1) + '</b>' : '') +
            name +
            '</h3><div><img alt="" src="/slides/' +
            file +
            '.webp"></div>' +
            (more ? '<figcaption>' + more + '</figcaption>' : '') +
            '</figure>',
        )
        .join('') +
      '</div>'
    : slide.pic
      ? '<div class="own">' + (source ? '<img alt="" src="' + source + '">' : '') + '</div>'
      : ''
  return framed(
    slide.title,
    cards ? show + words : words + show,
    cover ? 's-cover' : cards ? 's-wide' : words && show ? 's-pair' : 's-single',
    { safe, bare: cover },
  )
}
// About how wide a title is, in letters of Hangul, so that a long one is written smaller.
const breadth = (text) => Math.ceil([...text].reduce((n, c) => n + (c > '\u1100' ? 1 : 0.55), 0) + 1)
// The sign, the leaves and the meadow around whatever is shown.
export const framed = (title, middle, look, { safe = (text) => text, bare } = {}) =>
  '<article class="slide ' +
  look +
  '">' +
  (bare ? '' : eaves + meadow) +
  (title
    ? '<h2 style="--long:' +
      breadth(title) +
      '">' +
      thing('step4') +
      '<span>' +
      safe(title) +
      '</span></h2>'
    : '') +
  '<div class="middle">' +
  middle +
  '</div></article>'

// What lies over the whole screen: the slides, or the word to look at the teacher.
export function createBoard(el, { button, safe, picture }) {
  let shown = ''
  function draw(state) {
    const html = !state
      ? ''
      : state.slide
        ? slideHtml(state.slide, { safe, picture }) +
          (state.teacher
            ? '<nav>' +
              button('present:off', Minimize, '작게 보기', '슬라이드 작게 보기') +
              button('slide:-1', ChevronLeft, '', '앞 슬라이드', '', state.page === 0) +
              '<b>' +
              (state.page + 1) +
              ' / ' +
              state.total +
              '</b>' +
              button('slide:1', ChevronRight, '', '다음 슬라이드', '', state.page === state.total - 1) +
              '<span>' +
              '#명 접속'.replace('#', state.online) +
              '</span>' +
              (state.page === state.total - 1
                ? button('stage:2', Hammer, '짓기 시작', '2단계 짓기 시작', 'primary')
                : button('stage:2', SkipForward, '건너뛰기', '설명 건너뛰고 짓기 시작')) +
              '</nav>'
            : '<footer>' + safe(state.name) + '</footer>')
        : state.follow
          ? '<div class="along">' + button('none', Lock, '선생님과 함께 구경하는 중') + '</div>'
          : '<div class="stop"><img alt="" src="/slides/sunflower.webp"><h2>선생님을 봐 주세요</h2><p>짓던 집은 그대로 있어요. 곧 이어서 할 수 있어요.</p></div>'
    if (html === shown) return
    shown = html
    el.hidden = !state
    el.className = state?.follow ? 'open' : state?.teacher ? 'stand' : ''
    el.innerHTML = html
  }
  return { draw }
}

// The window in which a teacher writes the slides.
export function editorHtml(deck, at, { button, safe, picture }) {
  const slide = deck[at]
  return (
    '<div class="editor"><ol>' +
    deck
      .map(
        (one, i) =>
          '<li>' +
          button(
            'deckPick:' + i,
            null,
            '<small>' + (i + 1) + '</small>' + slideHtml(one, { safe, picture }),
            i + 1 + '. ' + safe(one.title),
            i === at ? 'on' : '',
          ) +
          '</li>',
      )
      .join('') +
    '<li>' +
    button('deckAdd', Plus, '슬라이드 추가', '슬라이드 추가', 'soft', deck.length >= mostSlides) +
    '</li></ol><form id="slideForm"><div class="preview">' +
    slideHtml(slide, { safe, picture }) +
    '</div><input name="title" maxlength="60" autocomplete="off" aria-label="제목" placeholder="제목" value="' +
    safe(slide.title) +
    '"><textarea name="body" maxlength="400" aria-label="내용" placeholder="학생들에게 알려 줄 내용">' +
    safe(slide.body) +
    '</textarea><div class="row"><label class="soft">' +
    createElement(ImagePlus).outerHTML +
    (slide.pic || slide.art ? '그림 바꾸기' : '그림 넣기') +
    '<input type="file" name="picture" accept="image/*" hidden></label>' +
    (slide.pic || slide.art ? button('deckBare', X, '그림 빼기', '그림 빼기', 'soft') : '') +
    button('deckMove:-1', ArrowUp, '', '앞으로 옮기기', 'soft', at === 0) +
    button('deckMove:1', ArrowDown, '', '뒤로 옮기기', 'soft', at === deck.length - 1) +
    button('deckDrop', Trash2, '', '이 슬라이드 지우기', 'soft', deck.length === 1) +
    '</div><div class="row">' +
    button('deckReset', Undo2, '기본 슬라이드로', '기본 슬라이드로 되돌리기', 'soft') +
    button('close', Check, '다 고쳤어요', '다 고쳤어요', 'primary') +
    '</div></form></div>'
  )
}
// A photo made small enough to reach thirty tablets quickly.
export async function shrink(file) {
  const image = await createImageBitmap(file)
  for (const [side, quality] of [
    [1280, 0.8],
    [1024, 0.7],
    [800, 0.6],
  ]) {
    const scale = Math.min(1, side / Math.max(image.width, image.height))
    const sheet = document.createElement('canvas')
    sheet.width = Math.max(1, Math.round(image.width * scale))
    sheet.height = Math.max(1, Math.round(image.height * scale))
    const pen = sheet.getContext('2d')
    pen.fillStyle = '#fff'
    pen.fillRect(0, 0, sheet.width, sheet.height)
    pen.drawImage(image, 0, 0, sheet.width, sheet.height)
    const data = sheet.toDataURL('image/jpeg', quality)
    if (data.length < 400000) return data
  }
}
