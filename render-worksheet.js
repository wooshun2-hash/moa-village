// Writes the three-page worksheet a teacher prints before the lesson, in Korean and in English:
// what kind of house it will be, how it looks from three sides, and the whole of it with its yard.
import { chromium } from 'playwright-core'
import { readFileSync, writeFileSync } from 'node:fs'

const inline = (file, type) =>
  'data:' + type + ';base64,' + readFileSync(new URL(file, import.meta.url)).toString('base64')
const font = inline(
  'node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2',
  'font/woff2',
)
const round = inline('node_modules/@fontsource/jua/files/jua-korean-400-normal.woff2', 'font/woff2')
const roundLatin = inline('node_modules/@fontsource/jua/files/jua-latin-400-normal.woff2', 'font/woff2')
const picture = (name) => inline('public/slides/' + name + '.webp', 'image/webp')
const words = {
  ko: {
    title: '우리 집 설계 활동지',
    who: ['학년', '반', '번호', '이름'],
    idea: '1. 어떤 집을 지을까요?',
    lives: '누가 살 집인가요?',
    livesHint: '예: 우리 가족, 할머니와 강아지, 우주 비행사',
    purpose: '무엇을 하기 좋은 집인가요?',
    purposes: ['편하게 쉬기', '친구와 놀기', '책 읽고 공부하기', '동물과 살기', '물건 만들기', '기타:'],
    special: '우리 집의 특징 세 가지',
    specialHint: '예: 햇빛이 잘 드는 큰 창문, 별을 보는 옥상',
    name: '집의 이름을 지어 주세요',
    rooms: '2. 어떤 방이 필요할까요?',
    table: ['방 이름', '필요한 까닭', '꼭 놓을 물건'],
    example: ['예) 부엌', '함께 요리하려고', '식탁, 냉장고'],
    look: '3. 집의 겉모습을 정해요',
    floors: ['층수', '1층', '2층', '3층', '지하도 있어요'],
    roofs: ['지붕', '뾰족 지붕', '평평한 지붕', '기와지붕', '초가지붕'],
    wall: '벽의 재료와 색',
    yard: '마당에 둘 것',
    after: '집을 다 지은 뒤에 써요: 설계와 달라진 점과 그 까닭',
    draw: '4. 세 방향에서 본 모습을 그려요',
    scale: '점과 점 사이가 1m쯤이에요. 방문 하나의 너비와 비슷해요.',
    plan: [
      '위에서 본 모습',
      '평면도',
      '지붕을 열고 내려다본 1층이에요. 벽, 문, 창문, 방 이름을 그려요.',
    ],
    front: ['앞에서 본 모습', '정면도', '길에서 본 모습이에요. 점선이 땅이에요.'],
    right: ['오른쪽에서 본 모습', '우측면도', '집의 오른쪽에 서서 본 모습이에요.'],
    road: '▼ 길',
    how: '이렇게 그려요',
    signs: ['벽', '문', '창문'],
    whole: '5. 집과 마당을 한눈에 그려요',
    aerial: [
      '하늘에서 비스듬히 본 모습',
      '조감도',
      '새가 되어 내려다본다고 생각해요. 집, 지붕, 마당, 나무, 길까지 그리고 색칠해요.',
    ],
    sample: '이런 느낌이에요',
    proud: '가장 자랑하고 싶은 곳',
    tip: '앞에서 본 집의 너비는 위에서 본 너비와 같아야 해요.',
  },
  en: {
    title: 'My House Design Sheet',
    who: ['Grade', 'Class', 'No.', 'Name'],
    idea: '1. What kind of house will you build?',
    lives: 'Who will live in it?',
    livesHint: 'e.g. my family, Grandma and her dog, an astronaut',
    purpose: 'What is it a good place for?',
    purposes: ['Resting', 'Playing', 'Reading', 'Pets', 'Making things', 'Other:'],
    special: 'Three special things about it',
    specialHint: 'e.g. big sunny windows, a star deck',
    name: 'Give your house a name',
    rooms: '2. Which rooms does it need?',
    table: ['Room', 'Why it is needed', 'Must-have things'],
    example: ['e.g. Kitchen', 'to cook together', 'table, fridge'],
    look: '3. How will it look outside?',
    floors: ['Floors', '1', '2', '3', 'with a cellar'],
    roofs: ['Roof', 'Pointed', 'Flat', 'Tiled', 'Thatched'],
    wall: 'Wall material and color',
    yard: 'Things in the yard',
    after: 'After building: what changed from your design, and why?',
    draw: '4. Draw your house',
    scale: 'From dot to dot is about 1 m, as wide as a door.',
    plan: [
      'From above',
      'floor plan',
      'Floor 1 with the roof off. Draw walls, doors, windows. Name the rooms.',
    ],
    front: ['From the front', 'front view', 'Seen from the road. The dashed line is the ground.'],
    right: ['From the right', 'right view', 'Seen from the right side of the house.'],
    road: '▼ Road',
    how: 'How to draw it',
    signs: ['Wall', 'Door', 'Window'],
    whole: '5. Draw the whole place',
    aerial: [
      'From the sky',
      'bird’s-eye view',
      'Imagine you are a bird looking down. Draw and color the house, roof, yard, trees and road.',
    ],
    sample: 'Something like this',
    proud: 'What I am proudest of',
    tip: 'The house must be as wide from the front as it is from above.',
  },
}
// Free room to draw in. Faint dots a metre apart help to keep the three views alike.
const cell = 7.7
function space(w, h, { ground = false } = {}) {
  const dots = []
  for (let x = 1; x < w; x++)
    for (let y = 1; y < h; y++) dots.push(`<circle cx="${x}" cy="${y}" r=".035"/>`)
  return `<svg class="space" style="width:${w * cell}mm;height:${h * cell}mm" viewBox="0 0 ${w} ${h}">${dots.join('')}${ground ? `<path d="M.1 ${h - 0.35}H${w - 0.1}"/>` : ''}</svg>`
}
const line = (n = 1) => '<div class="line"></div>'.repeat(n)
const box = (label) => `<label><i></i>${label}</label>`
const leaf = (x, y, turn, size, color) =>
  `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${size})" fill="${color}" d="M0 0C-7-3-9-12-3-20-1-15 0-15 1-20 8-13 7-3 0 0Z"/>`
// A hill of grass along the bottom, with leaves in the band on top.
const hill =
  '<svg class="hill" viewBox="0 0 297 16" preserveAspectRatio="none"><path fill="#bfe08f" d="M0 7C30 1 58 9 92 6S150 0 188 5s70 3 109-2V16H0Z"/><path fill="#8ecb6a" d="M0 11c34-5 66 2 104-1s78-4 116 0 55 1 77-2v8H0Z"/></svg>'
const band = `<svg class="band" viewBox="0 0 297 25" preserveAspectRatio="none"><path fill="#7ac27c" d="M0 0H297V20q-6 5-12 0t-12 0-12 0-12 0-12 0-12 0-12 0-12 0-12 0-12 0-12 0-12 0-12 0-12 0-12 0-12 0-12 0-12 0-12 0-12 0-12 0-12 0-12 0-12 0-9 0Z"/>${[14, 47, 83, 118, 152, 190, 226, 262, 288].map((x, i) => leaf(x, i % 2 ? 9 : 15, (i * 67) % 360, 0.42, '#8fd08c')).join('')}</svg>`
function sheet(lang) {
  const w = words[lang]
  const art = (name, style) => `<img class="art" src="${picture(name)}" style="${style}">`
  // The title hangs from the leaves as a wooden sign, every letter a little askew.
  const letters = (text) =>
    [...text]
      .map((c, i) => (c === ' ' ? ' ' : `<i style="--t:${[-5, 3, -2, 5, -3, 4][i % 6]}deg">${c}</i>`))
      .join('')
  const head = (title) => {
    const [, n, text] = title.match(/^(?:(\d)\. )?(.*)$/)
    return `${band}<header><div class="sign ${n ? 'part' : ''}">${n ? `<em>${n}</em>` : `<img src="${picture('step4')}">`}<h1>${letters(text)}</h1></div><div class="who">${w.who.map((x, i) => `<span class="w${i}">${x}</span>`).join('')}</div></header>`
  }
  const choice = ([label, ...all]) =>
    `<div class="choice"><b>${label}</b><div>${all.map(box).join('')}</div></div>`
  const card = (color, title, body, look = '') =>
    `<article class="${color} ${look}"><h2>${title}</h2>${body}</article>`
  const view = (color, [name, term, hint], body) =>
    card(color, `${name}<em>${term}</em>`, `<p>${hint}</p>${body}`, 'view')
  const door =
    '<path d="M1 7H8M19 7H26" class="thick"/><path d="M8 7V-4A11 11 0 0 1 19 7" class="thin"/>'
  const glass = '<path d="M1 7H8M19 7H26" class="thick"/><path d="M8 5H19V9H8Z" class="thin"/>'
  const sign = (box, shape, name) => `<span><svg viewBox="0 ${box} 27 15">${shape}</svg>${name}</span>`
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>${w.title}</title><style>
@font-face{font-family:P;src:url(${font});font-weight:45 920}
@font-face{font-family:J;src:url(${round})}
@font-face{font-family:J;src:url(${roundLatin});unicode-range:U+0-FF,U+2000-206F}
@page{size:A4 landscape;margin:0}
*{box-sizing:border-box;margin:0}
body{font:550 11pt/1.4 P;color:#5b4632;word-break:keep-all;-webkit-print-color-adjust:exact}
h1,h2,b,th,.who,.eg,.signs,.road{font-family:J;font-weight:400}
section{width:297mm;height:209.8mm;page-break-after:always;overflow:hidden;position:relative;background:#fbf3dc}
section:last-of-type{page-break-after:auto}
.band,.hill{position:absolute;left:0;width:100%;display:block}.band{top:0;height:25mm}.hill{bottom:0;height:16mm}
.art{position:absolute;z-index:2}
header{position:absolute;top:0;left:11mm;right:11mm;height:20mm;display:flex;align-items:center;justify-content:space-between}
header{z-index:3}
.sign{position:relative;top:1.6mm;height:17mm;display:flex;align-items:center;gap:3mm;padding:0 8mm 0 5mm;border-radius:5mm;background:repeating-linear-gradient(#d69b60 0 5.4mm,#cd9055 5.4mm 5.9mm);border:.9mm solid #a96f3d;box-shadow:0 1mm 0 #5a9a5f}
.sign::before,.sign::after{content:'';position:absolute;top:-6mm;width:1.3mm;height:6mm;background:#a96f3d;left:12mm}.sign::after{left:auto;right:12mm}
.sign img{height:17mm;margin:-1mm 0 0 -2mm}
.sign em{font:16pt/9.6mm J;font-style:normal;width:9.6mm;text-align:center;border-radius:50%;background:#f7cf57;color:#7a4f27;box-shadow:0 0 0 .8mm #fff8e6}
h1{font-size:24pt;line-height:1;white-space:pre}.part h1{font-size:18pt}.part{height:14.5mm;top:.8mm}
h1 i{display:inline-block;font-style:normal;transform:rotate(var(--t));color:#fff8e6;-webkit-text-stroke:1.5mm #7a4f27;paint-order:stroke fill}
.who{display:flex;gap:1.5mm 5mm;font-size:12pt;background:#fffdf5;border-radius:6mm;padding:1.6mm 6mm 2.4mm}
.who span{display:flex;align-items:flex-end;gap:2mm}
.who span::after{content:'';border-bottom:.35mm solid #c9b48f;width:11mm;height:7mm}.who .w3::after{width:32mm}
article{--c:#7ac27c;background:#fffdf5;border:.7mm solid var(--c);border-radius:6mm;padding:7.5mm 6mm 4mm;position:relative}
.green{--c:#7ac27c}.orange{--c:#f2a45c}.blue{--c:#79c4cf}.pink{--c:#f09a8d}.yellow{--c:#eabb45}
h2{position:absolute;top:-4mm;left:5mm;background:var(--c);color:#fff;font-size:13.5pt;line-height:1;padding:1.8mm 5mm 1.6mm;border-radius:5mm;white-space:nowrap}
h2 em{font-style:normal;font-size:10.5pt;margin-left:2.5mm;opacity:.92}
b{font-size:12.5pt;color:#6b4c2c}small{font-size:9pt;color:#9a8465;margin-left:2mm;font-weight:500}
.first{position:absolute;left:11mm;right:11mm;top:32mm;bottom:15mm;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr auto;gap:8.5mm 8mm}
.side{display:grid;gap:8.5mm}.left{grid-template-rows:auto 1fr}.right{grid-template-rows:1fr auto}
.fill{display:flex;flex-direction:column;justify-content:space-between}
.line{border-bottom:.35mm solid #d3c09c;height:9mm}
.nums{counter-reset:n}.nums .line{counter-increment:n;padding-top:3.4mm}.nums .line::before{content:counter(n);font:10pt/5mm J;color:#fff;background:#f2a45c;border-radius:50%;display:inline-block;width:5mm;text-align:center}
label{display:inline-flex;align-items:center;gap:1.6mm;white-space:nowrap}label i{width:4.4mm;height:4.4mm;border:.45mm solid #b99a6b;border-radius:1.3mm;background:#fff}
.boxes{display:grid;grid-template-columns:repeat(3,auto);gap:2.4mm 3mm;margin-top:2mm;justify-content:space-between}
.choice{display:flex;gap:4mm;margin-bottom:2.6mm;align-items:baseline}.choice b{flex:0 0 13mm}.choice div{display:flex;flex-wrap:wrap;gap:1.6mm 4mm}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:6mm}
table{width:100%;height:100%;border-collapse:separate;border-spacing:0;border:.4mm solid #e3cf9f;border-radius:3mm;overflow:hidden}
th,td{border-right:.3mm solid #ead9b3;border-bottom:.3mm solid #ead9b3;padding:0 2.5mm;text-align:left}th:last-child,td:last-child{border-right:0}tr:last-child td{border-bottom:0}
th{background:#fbe9b4;height:8mm;font-size:12pt;color:#6b4c2c}td{height:9.6mm}td.eg{font:500 10pt P;color:#a08a6a;height:8mm}
th:nth-child(1){width:25%}th:nth-child(2){width:37%}
.plate{background:#c98d55;border:.7mm solid #a96f3d;border-radius:5mm;padding:3mm 5mm 3.6mm;display:flex;align-items:center;gap:4mm;position:relative}
.plate b{color:#fff;flex:none}.plate i{flex:1;height:11mm;background:#fff8e6;border-radius:3mm}
.after{grid-column:1/3;padding-right:34mm}
.second{position:absolute;left:9mm;right:9mm;top:30mm;display:grid;grid-template-columns:${14 * cell + 12}mm 1fr;gap:8mm 8mm}
.view{padding:5.6mm 6mm 3.4mm;height:fit-content}.view p{font-size:9pt;color:#8a7352;line-height:1.3}
.space{display:block;margin-top:1mm;background:#fff;border:.35mm solid #ecdcb8;border-radius:3mm}.space circle{fill:#c9b48c}.space path{stroke:#c0a071;stroke-width:.06;stroke-dasharray:.25 .15;fill:none}
.road{position:absolute;left:50%;bottom:-3.4mm;transform:translateX(-50%);font-size:11pt;line-height:1;background:#c98d55;color:#fff;border-radius:4mm;padding:1.4mm 6mm 1.2mm}
.third{position:absolute;left:9mm;right:9mm;top:30mm;bottom:13mm;display:grid;grid-template-columns:1fr 66mm;gap:8mm}
.third .view{height:100%;display:flex;flex-direction:column}.sky{flex:1;margin-top:1.5mm;background:#fff;border:.35mm solid #ecdcb8;border-radius:3mm}
.aside{grid-template-rows:auto 1fr}.sample{padding:6mm 3mm 2mm}.sample img{width:100%;display:block}.proud{padding:6mm 6mm 9mm}
.how{position:absolute;right:9mm;top:30mm;width:${297 - 18 - 14 * cell - 12 - 8}mm;height:73mm;padding:6mm 5mm 3mm}
.how .eg{display:grid;grid-template-columns:repeat(3,1fr);gap:2mm;text-align:center;font-size:11pt}.how img{width:100%;display:block}
.signs{display:flex;justify-content:space-around;margin:2.5mm 0 2mm;font-size:11pt;background:#fdf3d3;border-radius:4mm;padding:1.5mm 3mm}.signs span{display:flex;align-items:center;gap:2mm}
.signs svg{width:13mm;height:7.2mm}.thick{stroke:#5b4632;stroke-width:2.6;fill:none}.thin{stroke:#5b4632;stroke-width:1.1;fill:none}
.how p{font-size:9.8pt;line-height:1.45}
</style><section>${head(w.title)}${hill}<div class="first"><div class="side left">
<div class="plate"><b>${w.name}</b><i></i></div>
${card('orange', w.idea, `<div><b>${w.lives}</b><small>${w.livesHint}</small>${line()}</div><div><b>${w.purpose}</b><div class="boxes">${w.purposes.map(box).join('')}</div></div><div class="nums"><b>${w.special}</b><small>${w.specialHint}</small>${line(3)}</div>`, 'fill')}
</div><div class="side right">
${card('blue', w.rooms, `<table><tr>${w.table.map((x) => `<th>${x}</th>`).join('')}</tr><tr>${w.example.map((x) => `<td class="eg">${x}</td>`).join('')}</tr>${'<tr><td></td><td></td><td></td></tr>'.repeat(4)}</table>`)}
${card('pink', w.look, `${choice(w.floors)}${choice(w.roofs)}<div class="pair"><div><b>${w.wall}</b>${line()}</div><div><b>${w.yard}</b>${line()}</div></div>`)}
</div>${card('green', w.after, line(2), 'after')}</div>
${art('apple', 'width:33mm;right:8mm;bottom:5mm')}${art('flowers', 'width:17mm;left:9mm;bottom:-1mm')}${art('mushroom', 'width:9mm;left:140mm;bottom:2mm')}</section>
<section>${head(w.draw)}${hill}<div class="second">
${view('green', w.plan, `<span class="road">${w.road}</span>${space(14, 8)}`)}<div></div>
${view('orange', w.front, space(14, 8, { ground: true }))}${view('blue', w.right, space(18, 8, { ground: true }))}</div>
${card('yellow', w.how, `<div class="eg">${['plan', 'front', 'right'].map((k) => `<div><img src="${picture(k)}">${w[k][0]}</div>`).join('')}</div><div class="signs">${sign(-0.5, '<path d="M1 7H26" class="thick"/>', w.signs[0])}${sign(-5, door, w.signs[1])}${sign(-0.5, glass, w.signs[2])}</div><p>${w.scale}<br>${w.tip}</p>`, 'how')}
${art('cherry', 'width:17mm;right:13mm;bottom:2mm')}${art('sunflower', 'width:13mm;right:34mm;bottom:2mm')}${art('mushroom', 'width:10mm;right:4mm;bottom:3mm')}</section>
<section>${head(w.whole)}${hill}<div class="third">
${view('green', w.aerial, '<div class="sky"></div>')}<div class="side aside">
${card('yellow', w.sample, `<img src="${picture('step4')}">`, 'sample')}
${card('orange', w.proud, line(7), 'proud fill')}</div></div>
${art('flowers', 'width:17mm;right:52mm;bottom:-1.5mm')}${art('apple', 'width:22mm;right:12mm;bottom:2mm')}${art('mushroom', 'width:10mm;left:12mm;bottom:1mm')}${art('sunflower', 'width:13mm;right:35mm;bottom:1mm')}</section></html>`
}
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  for (const [lang, file] of [
    ['ko', 'worksheet.pdf'],
    ['en', 'worksheet-en.pdf'],
  ]) {
    const page = await browser.newPage()
    await page.setContent(sheet(lang))
    await page.evaluate(() => document.fonts.ready)
    writeFileSync('public/' + file, await page.pdf({ preferCSSPageSize: true, printBackground: true }))
    // Small pictures of the pages for the teacher's screen.
    await page.evaluate(() => (document.documentElement.style.zoom = 0.5))
    for (const [i, one] of (await page.$$('section')).entries()) {
      const png = (await one.screenshot()).toString('base64')
      const webp = await page.evaluate(async (png) => {
        const image = new Image()
        image.src = 'data:image/png;base64,' + png
        await image.decode()
        const canvas = Object.assign(document.createElement('canvas'), { width: 480, height: 339 })
        canvas.getContext('2d').drawImage(image, 0, 0, 480, 339)
        return canvas.toDataURL('image/webp', 0.85).split(',')[1]
      }, png)
      const name = file.replace('.pdf', '-' + (i + 1) + '.webp')
      writeFileSync('public/slides/' + name, Buffer.from(webp, 'base64'))
    }
  }
} finally {
  await browser.close()
}
