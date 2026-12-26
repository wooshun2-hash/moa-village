import { Mail, MailOpen, PenLine, Send, Trash2 } from 'lucide'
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
        : '<p class="hint">왼쪽 콘솔에서 편지 수를 정하면 학생들이 쓸 수 있어요.</p>') +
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
            : '<p class="hint">구경 시간이 되면 편지를 쓰러 갈 수 있어요.</p>'),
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
        '우체통에 넣기' +
        (left === Infinity ? '' : ' · ' + left + '통 남음') +
        '</button></form>',
      'pair',
    )
  }
  const starter = (kind, i) => starters[kind][i]
  return { allLetters, mailbox, paper, starter }
}
