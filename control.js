import { Copy, Lock, LockOpen, PanelLeftClose, PanelLeftOpen, Pause, Play, QrCode } from 'lucide'
import { Square, Timer, Users } from 'lucide'
import { lessonName, minutes } from './lesson.js'

// The teacher's console beside the map. Every press works at once for the whole class.
export function createControl(el, { button, safe, nameOf, placeOf }) {
  const choice = (action, values, current, label) =>
    '<div class="segments">' +
    values
      .map((v) => button(action + ':' + v, null, label(v), label(v), v === current ? 'on' : ''))
      .join('') +
    '</div>'
  function parts({ code, locked, lesson, left, houses, letters, online, at, open }) {
    if (!open) return { fold: button('console', PanelLeftOpen, '수업 콘솔', '수업 콘솔 펼치기') }
    const done = houses.filter((h) => h.done).length
    const running = lesson.ends !== null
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
      stroll:
        '<h3>마을 산책</h3>' +
        choice('stroll', ['off', 'on'], lesson.walk ? 'on' : 'off', (v) =>
          v === 'on' ? '열기' : '닫기',
        ),
      clock:
        '<h3>제한 시간</h3>' +
        (left === null
          ? choice('timer', minutes, null, (m) => m + '분') +
            '<form id="timeForm"><input name="minutes" type="number" min="1" max="180" required aria-label="분" placeholder="직접 입력"><button>분 시작</button></form>'
          : '<strong class="time" data-clock></strong><div class="line">' +
            (left
              ? button(
                  running ? 'timer:pause' : 'timer:go',
                  running ? Pause : Play,
                  running ? '멈추기' : '이어서',
                )
              : '') +
            button('timer:more', Timer, '5분 더', '5분 더 주기') +
            button('timer:stop', Square, '끝내기', '타이머 끝내기') +
            '</div>'),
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
      quota:
        '<h3>한 사람이 쓸 편지</h3>' +
        choice('quota', [0, 1, 2, 3, 5, 10], lesson.quota, (n) => (n ? String(n) : '없음')) +
        (lesson.quota && !lesson.walk ? '<p>편지를 쓰려면 마을 산책을 열어 주세요.</p>' : ''),
      class:
        '<h3>학생 <em>' +
        houses.length +
        '</em>완성한 집 <em>' +
        done +
        '</em>' +
        button('members', Users, '관리', 'QR 코드와 학생 관리') +
        '</h3>' +
        (houses.length
          ? '<div class="pupils">' +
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
                    (lesson.quota ? '편지 ' + wrote(id) + '/' + lesson.quota : placeOf(id)) +
                    '</small><span class="' +
                    (done ? 'done' : '') +
                    '">' +
                    (done ? '완성됨' : '짓는 중') +
                    '</span>',
                  placeOf(id) + ' 보기',
                  id === at ? 'on' : '',
                ),
              )
              .join('') +
            '</div>'
          : '<p>QR을 찍거나 방 코드를 입력하면 여기에 나타나요</p>'),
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
        el.append(part)
      }
      const typing = part.contains(document.activeElement) && document.activeElement.name
      const words = typing && document.activeElement.value
      const top = part.querySelector('.pupils')?.scrollTop ?? 0
      part.innerHTML = html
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
