import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Copy, Download, Maximize } from 'lucide'
import { createElement, PenLine, Settings, SkipForward, Users, X } from 'lucide'
import { framed, slideHtml } from './board.js'

const stages = ['접속', '설명', '짓기', '구경']
// The way through a lesson. Every stage can be gone back to.
export const stepper = (stage, button) =>
  '<div class="stages">' +
  stages
    .map((name, i) =>
      button(
        'stage:' + i,
        null,
        '<i>' + i + '</i>' + name,
        i + '단계 ' + name,
        stage === i ? 'on' : stage > i ? 'past' : '',
      ),
    )
    .join('') +
  '</div>'

// What the teacher works with before there is anything to see on the map: the way in for the class,
// then the worksheet and the slides.
export function createPrep(el, { button, safe, picture, qr }) {
  const parts = {
    head: ({ stage }) =>
      '<b><img alt="" src="/house.png">우리 반 마을</b>' +
      stepper(stage, button) +
      '<div>' +
      button('members', Users, '학생 관리', '우리 반 관리', 'soft') +
      button('settings', Settings, '', '설정과 도움말', 'soft') +
      '</div>',
    body: ({ stage, code, host, pupils, slide, sheet }) =>
      stage === 0
        ? framed(
            '우리 반 마을에 들어와요',
            '<div class="gate"><div class="pane"><img class="qr" alt="입장 QR 코드"><p>QR을 찍어요</p></div><div class="pane way"><p><span>' +
              safe(host) +
              '</span>방 코드를 넣어요</p><strong>' +
              safe(code) +
              '</strong>' +
              button('copyLink', Copy, '초대 링크 복사', '초대 링크 복사', 'soft') +
              '</div><div class="pane came' +
              (pupils.length > 12 ? ' many' : '') +
              '"><h3>들어온 학생 <em>' +
              pupils.filter((p) => p.online).length +
              '</em></h3><div>' +
              (pupils
                .map(
                  ({ id, name, online }) =>
                    '<span class="' +
                    (online ? '' : 'off') +
                    '">' +
                    safe(name) +
                    button('kick:' + id, X, '', '내보내기: ' + name) +
                    '</span>',
                )
                .join('') || '<p>학생이 들어오면 이름이 나와요</p>') +
              '</div></div></div>',
            's-gate',
          )
        : '<div class="lay"><div class="fit"><div>' +
          slideHtml(slide, { safe, picture }) +
          '</div></div><aside><section><h3>설계 활동지</h3><div class="fan">' +
          [1, 2, 3].map((n) => '<img alt="" src="/slides/' + sheet + '-' + n + '.webp">').join('') +
          '</div><p>수업 전에 뽑아서 나눠 주세요. 3쪽이에요.</p><a href="/' +
          sheet +
          '.pdf" download>' +
          createElement(Download).outerHTML +
          'PDF 받기</a></section><section><h3>슬라이드</h3><p>학생 화면에도 똑같이 나와요.</p>' +
          button('present:on', Maximize, '크게 보기', '슬라이드 크게 보기', 'soft') +
          button('deckEdit', PenLine, '고치기', '슬라이드 고치기', 'soft') +
          '</section></aside></div>',
    foot: ({ stage, page, total }) =>
      stage === 0
        ? button('stage:2', SkipForward, '설명 건너뛰기', '설명 건너뛰고 짓기 시작', 'soft') +
          button('stage:1', ArrowRight, '설명 시작', '1단계 설명 시작', 'next')
        : button('stage:0', ArrowLeft, '접속으로', '0단계 접속으로 돌아가기', 'soft') +
          '<div>' +
          button('slide:-1', ChevronLeft, '', '앞 슬라이드', 'soft', page === 0) +
          '<b>' +
          (page + 1) +
          ' / ' +
          total +
          '</b>' +
          button('slide:1', ChevronRight, '', '다음 슬라이드', 'soft', page === total - 1) +
          '</div>' +
          (page === total - 1
            ? button('stage:2', ArrowRight, '짓기 시작', '2단계 짓기 시작', 'next')
            : button('stage:2', SkipForward, '건너뛰기', '설명 건너뛰고 짓기 시작', 'soft')),
  }
  const shown = {}
  function draw(state) {
    el.hidden = !state
    if (!state) return
    // Only what changed is drawn again, so that no press gets lost while the class comes in.
    for (const [name, part] of Object.entries(parts)) {
      const html = part(state)
      if (shown[name] === html) continue
      shown[name] = html
      let box = el.querySelector('.' + name)
      if (!box) {
        box = document.createElement('div')
        box.className = name
        el.append(box)
      }
      box.innerHTML = html
    }
    const img = el.querySelector('.qr:not([src])')
    if (img) qr().then((src) => (img.src = src))
  }
  return { draw }
}
