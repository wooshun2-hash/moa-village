import {
  Check,
  Copy,
  Hammer,
  House,
  KeyRound,
  Lock,
  LockOpen,
  MapPin,
  Play,
  School,
  Trash2,
  Users,
} from 'lucide'
import { plots } from './catalog.js'

export const modeNames = {
  pick: ['선착순으로 고르기', '학생이 지도에서 빈 필지를 직접 골라요'],
  random: ['랜덤 배정', '입장하면 빈 필지 하나가 뽑혀요'],
  order: ['입장 순서대로', '마을 가운데 길부터 차례로 채워져요'],
}
// Screens around the village: the front page, the teacher's desk and choosing a plot.
export function createLobby({ button, modal, safe, read, store }) {
  const codes = new Map()
  const myRooms = () => read('rooms', [])
  function rememberRoom(code, key) {
    store('rooms', [{ code, key }, ...myRooms().filter((r) => r.code !== code)].slice(0, 10))
  }
  const errorLine = (message) => (message ? '<p class="wrong">' + message + '</p>' : '')
  function front() {
    const last = read('room', null)
    return (
      '<section class="front"><div class="title"><img alt="" src="/house.png"><h1>모아마을</h1><p>우리 반이 함께 짓는 마을</p></div>' +
      '<div class="doors float">' +
      (last
        ? button(
            'resume',
            Play,
            (last.teacher ? '선생님' : safe(last.name)) + ' · ' + safe(last.code) + ' 마을 이어하기',
            '이어하기',
            'primary',
          )
        : '') +
      button('join', Users, '우리 반 입장', '우리 반 입장', last ? 'soft' : 'primary') +
      button('teacher', School, '방 만들기 <small>선생님</small>', '방 만들기', 'soft') +
      button('solo', Hammer, '혼자 짓기', '혼자 짓기', 'soft') +
      '</div><div class="samples">' +
      button('demo', House, '샘플 마을 구경') +
      button('demoPlan', House, '2층 집 샘플') +
      '</div></section>'
    )
  }
  function joinForm(code = '', name = '', message = '') {
    modal(
      '우리 반 입장',
      errorLine(message) +
        '<form id="joinForm"><label>방 코드<input name="code" required minlength="4" maxlength="10" pattern="[a-zA-Z0-9]{4,10}" autocomplete="off" placeholder="선생님이 알려준 코드" value="' +
        safe(code) +
        '"></label><label>별명<input name="name" required maxlength="10" autocomplete="off" placeholder="친구들이 알아볼 이름" value="' +
        safe(name) +
        '"></label><button class="wide primary">마을 입장</button></form>',
    )
  }
  const modeChoice = (current) =>
    '<fieldset class="choices"><legend>처음 온 학생의 필지</legend>' +
    Object.entries(modeNames)
      .map(
        ([id, [name, about]]) =>
          '<label><input type="radio" name="mode" value="' +
          id +
          '"' +
          (id === current ? ' checked' : '') +
          '><span><b>' +
          name +
          '</b><small>' +
          about +
          '</small></span></label>',
      )
      .join('') +
    '</fieldset>'
  function teacherForm(message = '') {
    const rooms = myRooms()
    modal(
      '방 만들기',
      errorLine(message) +
        '<form id="openForm">' +
        modeChoice('pick') +
        '<button class="wide primary">마을 열기</button></form>' +
        (rooms.length
          ? '<p>이 기기에서 연 마을</p><div class="options">' +
            rooms.map((r) => button('manage:' + safe(r.code), School, safe(r.code))).join('') +
            '</div>'
          : '') +
        '<br>' +
        button('keyForm', KeyRound, '다른 기기에서 연 마을 관리', '관리 코드로 열기', 'soft wide'),
    )
  }
  function keyForm(code = '', message = '') {
    modal(
      '관리 코드로 열기',
      errorLine(message) +
        '<form id="keyForm"><label>방 코드<input name="code" required maxlength="10" autocomplete="off" value="' +
        safe(code) +
        '"></label><label>관리 코드<input name="key" required maxlength="10" minlength="10" autocomplete="off" placeholder="10자리"></label><button class="wide primary">관리하기</button></form>',
    )
  }
  const memberRows = (list, mine) =>
    list
      .map(
        (m) =>
          '<div class="row member"><span><i class="dot ' +
          (m.online ? '' : 'off') +
          '"></i>' +
          safe(m.name) +
          '<small>' +
          plots[m.id].name +
          (m.gift ? ' · 짓는 중' : '') +
          '</small></span><b>' +
          safe(m.code) +
          '</b>' +
          (m.id === mine
            ? '<em>관리자</em>'
            : button('evict:' + m.id, Trash2, '', m.name + '의 자리 비우기', 'soft')) +
          '</div>',
      )
      .join('')
  // desk: { code, key, link, list, mode, locked }
  async function classroom(desk) {
    modal(
      '우리 반 관리',
      '<div class="invite"><img alt="입장 QR 코드"><div><small>방 코드</small><strong>' +
        safe(desk.code) +
        '</strong>' +
        button('copyLink', Copy, '초대 링크 복사', '초대 링크 복사', 'soft') +
        '</div></div><div class="row">' +
        button(
          'lock',
          desk.locked ? Lock : LockOpen,
          desk.locked ? '새 학생 입장 막음' : '새 학생 입장 받는 중',
          '새 학생 입장 바꾸기',
          desk.locked ? 'on' : 'soft',
        ) +
        button('showKey', KeyRound, '관리 코드', '관리 코드 보기', 'soft') +
        '</div>' +
        modeChoice(desk.mode) +
        '<p>학생 ' +
        desk.list.length +
        ' / 30명 · 이름 옆은 복구 코드예요</p><div class="members">' +
        (memberRows(desk.list) || '<p>아직 입장한 학생이 없어요</p>') +
        '</div>',
    )
    if (!codes.has(desk.link)) {
      const { default: QR } = await import('qrcode')
      codes.set(desk.link, await QR.toDataURL(desk.link, { margin: 1, width: 320 }))
    }
    const src = codes.get(desk.link)
    const img = document.querySelector('.invite img')
    if (img) img.src = src
  }
  function memberList(list, mine) {
    modal(
      '우리 반 관리',
      '<p>복구 코드를 잊은 친구에게 알려주세요. 이 화면은 친구들에게 보이지 않게 해 주세요.</p>' +
        memberRows(list, mine),
    )
  }
  // One pin over each plot; placed on screen by the caller.
  const pins = (names, chosen) =>
    '<div id="pins">' +
    plots
      .map((_, i) =>
        names[i]
          ? '<span class="pin" data-pin="' + i + '">' + safe(names[i]) + '</span>'
          : button(
              'claim:' + i,
              MapPin,
              '',
              plots[i].name + ' 빈 필지',
              'pin' + (i === chosen ? ' on' : ''),
            ).replace('<button', '<button data-pin="' + i + '"'),
      )
      .join('') +
    '</div>'
  const claimBar = (chosen) =>
    '<div class="walkbar float claim"><b>' +
    (chosen === null ? '집을 지을 빈 필지를 골라 주세요' : plots[chosen].name + '에 집을 지을까요?') +
    '</b>' +
    (chosen === null ? '' : button('settle', Check, '여기로 할래요', '여기로 할래요', 'primary')) +
    '</div>'
  return {
    front,
    joinForm,
    teacherForm,
    keyForm,
    classroom,
    memberList,
    pins,
    claimBar,
    rememberRoom,
    myRooms,
  }
}
