import { Mail, MailOpen, Pause, PenLine, Play, Send, Square, Timer, Trash2 } from 'lucide'
import { createElement } from 'lucide'

const svg = (icon) => createElement(icon).outerHTML
export const kinds = ['구경 후기', '편지']
const starters = [
  ['제일 멋진 곳은 ', '여기에 살면 ', '나도 따라 하고 싶은 건 '],
  ['안녕! 나는 ', '같이 놀아 줘서 ', '다음에 우리 '],
]
export const lessonName = (n) => '#차시'.replace('#', n)
export const minutes = [10, 20, 30, 40]
// Milliseconds left on a clock, or null when none is set. `skew` is how far this device's clock is off.
export function remaining(lesson, skew = 0, now = Date.now()) {
  if (!lesson) return null
  if (lesson.ends !== null) return Math.max(0, lesson.ends - now - skew)
  return lesson.left
}
export function clockText(ms) {
  const seconds = Math.ceil(ms / 1000)
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}

// The windows for running a lesson and for the mailboxes.
export function createLesson({ button, modal, safe, nameOf }) {
  const choice = (action, values, current, label) =>
    '<div class="segments">' +
    values
      .map((v) => button(action + ':' + v, null, label(v), label(v), v === current ? 'on' : ''))
      .join('') +
    '</div>'
  function plan(lesson, left, { done, all }) {
    const running = lesson.ends !== null
    modal(
      '수업 진행',
      '<div class="plan"><section><h3>몇 차시인가요?</h3><div class="counter">' +
        button('lessonNo:-1', null, '−', '차시 줄이기', 'soft', !lesson.n) +
        '<strong>' +
        (lesson.n ? lessonName(lesson.n) : '없음') +
        '</strong>' +
        button('lessonNo:1', null, '+', '차시 늘리기', 'soft') +
        '</div><form id="goalForm"><input name="goal" maxlength="20" autocomplete="off" aria-label="오늘 할 일" placeholder="오늘 할 일 (예: 지붕 꾸미기)" value="' +
        safe(lesson.goal) +
        '"><button class="soft">저장</button></form></section><section><h3>제한 시간</h3>' +
        (left === null
          ? choice('timer', minutes, null, (m) => m + '분') +
            '<form id="timeForm"><input name="minutes" type="number" min="1" max="180" required aria-label="분" placeholder="직접 입력"><button class="soft">분 시작</button></form>'
          : '<strong class="clock" data-clock>' +
            clockText(left) +
            '</strong><div class="row">' +
            (left
              ? button(
                  running ? 'timer:pause' : 'timer:go',
                  running ? Pause : Play,
                  running ? '멈추기' : '이어서',
                  '',
                  'soft',
                )
              : '') +
            button('timer:more', Timer, '5분 더', '5분 더 주기', 'soft') +
            button('timer:stop', Square, '끝내기', '타이머 끝내기', 'soft') +
            '</div>') +
        '</section><section class="across stroll"><div><h3>마을 산책</h3><p class="hint">' +
        (lesson.walk
          ? '학생들이 마을을 돌아다니고 친구 집을 구경해요.'
          : '지금은 자기 집만 지어요. 집이 완성되면 열어 주세요.') +
        ' 완성한 집 <b data-done>' +
        done +
        '/' +
        all +
        '</b></p></div>' +
        choice('stroll', ['off', 'on'], lesson.walk ? 'on' : 'off', (v) =>
          v === 'on' ? '열기' : '닫기',
        ) +
        '</section><section class="across"><h3>한 사람이 쓸 후기와 편지</h3>' +
        choice('quota', [0, 1, 2, 3, 5, 10], lesson.quota, (n) => (n ? n + '통' : '쓰지 않기')) +
        '<p class="hint">완성된 친구 집에 남길 수 있어요. 쓴 글은 받은 친구와 선생님만 봐요.' +
        (lesson.quota && !lesson.walk ? ' 편지를 쓰려면 마을 산책을 열어 주세요.' : '') +
        '</p></section></div>',
      'broad',
    )
  }
  const sheet = (letter, heading, extra = '') =>
    '<article class="letter kind' +
    letter.kind +
    '"><header><b>' +
    heading +
    '</b><small>' +
    kinds[letter.kind] +
    '</small>' +
    extra +
    '</header><p>' +
    safe(letter.text) +
    '</p></article>'
  // For the teacher: everything that was written, and who has not written yet.
  function allLetters(letters, residents, quota) {
    const count = (id) => letters.filter((l) => l.writer === id).length
    const late = residents.filter((id) => count(id) < quota)
    modal(
      '우리 반 편지 ' + letters.length,
      (quota
        ? '<p class="hint">' +
          (late.length
            ? '아직 덜 쓴 학생: ' +
              late.map((id) => safe(nameOf(id)) + ' ' + count(id) + '/' + quota).join(', ')
            : '모두 다 썼어요!') +
          '</p>'
        : '<p class="hint">‘수업 진행’에서 편지 수를 정하면 학생들이 쓸 수 있어요.</p>') +
        '<div class="letters">' +
        [...letters]
          .reverse()
          .map((l) =>
            sheet(
              l,
              safe(nameOf(l.writer)) + ' → ' + safe(nameOf(l.house)),
              button('unpost:' + l.id, Trash2, '', '이 글 지우기', 'soft'),
            ),
          )
          .join('') +
        '</div>',
      'broad post',
    )
  }
  function mailbox(letters, me, quota, walk) {
    const got = letters.filter((l) => l.house === me).reverse(),
      sent = letters.filter((l) => l.writer === me).reverse()
    modal(
      '내 우체통',
      '<div class="letters"><h3>' +
        svg(MailOpen) +
        '받은 글 ' +
        got.length +
        '</h3>' +
        (got.map((l) => sheet(l, safe(nameOf(l.writer)) + '에게서')).join('') ||
          '<p class="hint">아직 비어 있어요. 집을 완성하면 친구들이 글을 남길 수 있어요.</p>') +
        '<h3>' +
        svg(PenLine) +
        '내가 쓴 글 ' +
        sent.length +
        (quota ? ' / ' + quota : '') +
        '</h3>' +
        sent.map((l) => sheet(l, safe(nameOf(l.house)) + '에게')).join('') +
        '</div>' +
        (sent.length >= quota
          ? ''
          : walk
            ? button('findBox', Send, '편지 쓰러 가기', '편지 쓰러 가기', 'go')
            : '<p class="hint">선생님이 마을 산책을 열면 편지를 쓰러 갈 수 있어요.</p>'),
      'broad post',
    )
  }
  function paper(house, kind, left, text = '') {
    modal(
      safe(nameOf(house)) + '의 우체통',
      '<form id="letterForm" data-house="' +
        house +
        '" data-kind="' +
        kind +
        '"><div class="segments">' +
        kinds.map((name, i) => button('kind:' + i, null, name, name, i === kind ? 'on' : '')).join('') +
        '</div><textarea name="text" required maxlength="200" aria-label="쓸 내용" placeholder="' +
        ['집에서 마음에 든 곳을 써 주세요', '친구에게 하고 싶은 말을 써 주세요'][kind] +
        '">' +
        safe(text) +
        '</textarea><div class="starters">' +
        starters[kind].map((words, i) => button('starter:' + i, null, words.trim() + '…')).join('') +
        '</div><button class="go">' +
        svg(Mail) +
        '우체통에 넣기 · ' +
        left +
        '통 남음</button></form>',
      'pair',
    )
  }
  const starter = (kind, i) => starters[kind][i]
  return { plan, allLetters, mailbox, paper, starter }
}
