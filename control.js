import { Copy, Lock, LockOpen, PanelLeftClose, PanelLeftOpen, Pause, Play, QrCode } from 'lucide'
import { ArrowLeft, ArrowRight, BookOpen, Mail, Square, Timer, Users } from 'lucide'
import { lessonName, minutes } from './lesson.js'
import { stepper } from './prep.js'

const ways = { free: '각자 구경', follow: '함께 보기', lock: '멈추기' }
// The teacher's console beside the map. Every press works at once for the whole class.
export function createControl(el, { button, safe, nameOf, placeOf }) {
  const choice = (action, values, current, label) =>
    '<div class="segments">' +
    values
      .map((v) => button(action + ':' + v, null, label(v), label(v), v === current ? 'on' : ''))
      .join('') +
    '</div>'
  function parts({ code, locked, lesson, left, houses, letters, online, at, open, tool }) {
    if (!open) return { fold: button('console', PanelLeftOpen, '수업 콘솔', '수업 콘솔 펼치기') }
    const done = houses.filter((h) => h.done).length
    const running = lesson.ends !== null
    const { stage } = lesson
    const wrote = (id) => letters.filter((l) => l.writer === id).length
    return {
      room:
        '<div><small>방 코드</small><strong>' +
        safe(code) +
        '</strong></div>' +
        button('members', QrCode, '', 'QR 코드와 학생 관리') +
        button('copyLink', Copy, '<span></span>', '초대 링크 복사') +
        button(
          'lock',
          locked ? Lock : LockOpen,
          '',
          locked ? '새 학생 막음' : '새 학생 받는 중',
          locked ? 'barred' : '',
        ) +
        button('console', PanelLeftClose, '', '수업 콘솔 접기'),
      stage: stepper(stage, button),
      guide:
        stage === 2
          ? '<div class="handed"><b>제출 ' +
            done +
            ' / ' +
            houses.length +
            '</b><meter min="0" max="' +
            (houses.length || 1) +
            '" value="' +
            done +
            '"></meter></div>' +
            button('stage:3', ArrowRight, '구경 열기', '3단계 구경 열기', 'next') +
            '<p class="when">' +
            (houses.length && done === houses.length
              ? '모두 제출했어요. 이제 구경을 열어 주세요.'
              : '학생들이 집을 다 완성해서 제출하면 눌러 주세요.') +
            '</p>' +
            button('stage:1', ArrowLeft, '설명으로 돌아가기', '1단계 설명으로 돌아가기', 'back')
          : '<h3>구경하는 방법</h3>' +
            choice('hold', ['free', 'follow', 'lock'], lesson.hold ?? 'free', (v) => ways[v]) +
            '<p>' +
            {
              free: '학생마다 자유롭게 마을을 돌아다녀요.',
              follow: '선생님이 보는 곳이 학생 화면에 그대로 나와요.',
              lock: '학생 화면을 멈췄어요. 선생님을 보게 해요.',
            }[lesson.hold ?? 'free'] +
            '</p>' +
            button('stage:2', ArrowLeft, '짓기로 돌아가기', '2단계 짓기로 돌아가기', 'back'),
      class:
        '<h3>학생 <em>' +
        houses.length +
        '</em>' +
        (stage === 3 ? '제출 <em>' + done + '</em>' : '') +
        button('members', Users, '관리', 'QR 코드와 학생 관리') +
        '</h3>' +
        (houses.length
          ? (stage === 2 ? '<p>학생을 누르면 짓는 모습이 바로 보여요.</p>' : '') +
            '<div class="pupils">' +
            houses
              .map(({ id, done }) =>
                button(
                  'spot:' + id,
                  null,
                  '<i class="dot ' +
                    (online(id) ? '' : 'off') +
                    '"></i><b>' +
                    safe(nameOf(id)) +
                    '</b><small>' +
                    (lesson.quota && stage === 3
                      ? '편지 ' + wrote(id) + '/' + lesson.quota
                      : placeOf(id)) +
                    '</small><span class="' +
                    (done ? 'done' : '') +
                    '">' +
                    (done ? '제출함' : '짓는 중') +
                    '</span>',
                  placeOf(id) + ' 보기',
                  id === at ? 'on' : '',
                ),
              )
              .join('') +
            '</div>'
          : '<p>QR을 찍거나 방 코드를 입력하면 여기에 나타나요</p>'),
      extra:
        '<h3>부가 기능</h3><div class="line">' +
        button('tool:clock', Timer, '타이머', '타이머', tool === 'clock' ? 'on' : '') +
        (stage === 2
          ? button(
              lesson.hold ? 'hold:free' : 'hold:lock',
              Lock,
              lesson.hold ? '멈춤 풀기' : '화면 멈춤',
              lesson.hold ? '학생 화면 돌려주기' : '학생 화면 멈추기',
              lesson.hold ? 'barred' : '',
            )
          : button('tool:quota', Mail, '편지 수', '한 사람이 쓸 편지', tool === 'quota' ? 'on' : '')) +
        button('tool:lesson', BookOpen, '차시', '차시와 오늘 할 일', tool === 'lesson' ? 'on' : '') +
        '</div>',
      ...((tool === 'clock' || left !== null) && {
        clock:
          left === null
            ? choice('timer', minutes, null, (m) => m + '분') +
              '<form id="timeForm"><input name="minutes" type="number" min="1" max="180" required aria-label="분" placeholder="직접 입력"><button>분 시작</button></form>'
            : '<strong class="time" data-clock></strong><div class="line">' +
              (left
                ? button(
                    running ? 'timer:pause' : 'timer:go',
                    running ? Pause : Play,
                    '',
                    running ? '멈추기' : '이어서',
                  )
                : '') +
              button('timer:more', null, '+5분', '5분 더 주기') +
              button('timer:stop', Square, '', '타이머 끝내기') +
              '</div>',
      }),
      ...(tool === 'lesson' && {
        lesson:
          '<div class="line count"><h3>차시</h3>' +
          button('lessonNo:-1', null, '−', '차시 줄이기', '', !lesson.n) +
          '<b>' +
          (lesson.n ? lessonName(lesson.n) : '없음') +
          '</b>' +
          button('lessonNo:1', null, '+', '차시 늘리기') +
          '</div><form id="goalForm"><input name="goal" maxlength="20" autocomplete="off" aria-label="오늘 할 일" placeholder="오늘 할 일 (예: 지붕 꾸미기)" value="' +
          safe(lesson.goal) +
          '"><button>저장</button></form>',
      }),
      ...(tool === 'quota' &&
        stage === 3 && {
          quota:
            '<h3>한 사람이 쓸 편지</h3>' +
            choice('quota', [0, 1, 2, 3, 5, 10], lesson.quota, (n) => (n ? String(n) : '없음')),
        }),
    }
  }
  // Only what changed is drawn again, so that typing, scrolling and pressing go on undisturbed.
  const shown = new Map()
  function draw(state) {
    el.hidden = !state
    if (!state) {
      el.replaceChildren()
      return shown.clear()
    }
    const wanted = parts(state)
    el.classList.toggle('folded', !state.open)
    for (const name of [...shown.keys()])
      if (!(name in wanted)) {
        el.querySelector('[data-part="' + name + '"]').remove()
        shown.delete(name)
      }
    for (const [name, html] of Object.entries(wanted)) {
      if (shown.get(name) === html) continue
      let part = el.querySelector('[data-part="' + name + '"]')
      if (!part) {
        part = document.createElement('section')
        part.dataset.part = name
        const later = Object.keys(wanted).slice(Object.keys(wanted).indexOf(name) + 1)
        el.insertBefore(part, [...el.children].find((c) => later.includes(c.dataset.part)) ?? null)
      }
      const typing = part.contains(document.activeElement) && document.activeElement.name
      const words = typing && document.activeElement.value
      const top = part.querySelector('.pupils')?.scrollTop ?? 0
      part.innerHTML = html
      part.classList.toggle('running', !!part.querySelector('[data-clock]'))
      const list = part.querySelector('.pupils')
      if (list) list.scrollTop = top
      const field = typing && part.querySelector('[name="' + typing + '"]')
      if (field) {
        field.value = words
        field.focus()
      }
      shown.set(name, html)
    }
  }
  return { draw }
}
