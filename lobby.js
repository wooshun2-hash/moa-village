import {
  ArrowLeft,
  CircleCheck,
  CloudUpload,
  LogOut,
  UserRound,
  UserRoundPlus,
  DoorOpen,
  Copy,
  Delete,
  Languages,
  KeyRound,
  Lock,
  LockOpen,
  Map as MapIcon,
  School,
  Trash2,
} from 'lucide'
import { plots } from './catalog.js'
import { riverX } from './streets.js'

// Little pictures of how plots are handed out.
const tile = (x, y, color, extra = '') =>
  '<rect x="' + x + '" y="' + y + '" width="26" height="20" rx="5" fill="' + color + '"/>' + extra
const pictures = {
  pick:
    tile(6, 10, '#8fcf6a') +
    tile(37, 10, '#8fcf6a') +
    tile(68, 10, '#8fcf6a') +
    tile(6, 36, '#8fcf6a') +
    tile(
      37,
      36,
      '#ffd23f',
      '<path d="M50 46V20" stroke="#5a3206" stroke-width="3" stroke-linecap="round"/><path d="M50 19l17 6-17 7z" fill="#ea5b35"/>',
    ) +
    tile(68, 36, '#8fcf6a'),
  random:
    '<g transform="rotate(-9 50 33)"><rect x="28" y="11" width="44" height="44" rx="11" fill="#ea5b35"/>' +
    [
      [39, 22],
      [61, 22],
      [50, 33],
      [39, 44],
      [61, 44],
    ]
      .map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="4.4" fill="#fff"/>')
      .join('') +
    '</g>',
  order: [1, 2, 3]
    .map(
      (n, i) =>
        tile(6 + i * 31, 36 - i * 13, ['#ffd23f', '#a9d98a', '#8fcf6a'][i]) +
        '<text x="' +
        (19 + i * 31) +
        '" y="' +
        (51 - i * 13) +
        '">' +
        n +
        '</text>',
    )
    .join(''),
}

// Each language is called by its own name, so this one is not to be translated.
const english = globalThis.document?.documentElement.lang === 'en'
const otherLanguage = () => (english ? String.fromCharCode(0xd55c, 0xad6d, 0xc5b4) : 'English')

export const modeNames = {
  pick: ['선착순으로 고르기', '학생이 지도에서 빈 땅을 직접 골라요'],
  random: ['랜덤 배정', '입장하면 빈 땅 하나가 뽑혀요'],
  order: ['입장 순서대로', '마을 가운데 길부터 차례로 채워져요'],
}
// Screens around the village: the front page, the teacher's desk and choosing a plot.
export function createLobby({ button, modal, safe, svg, read, store }) {
  const codes = new Map()
  const myRooms = () => read('rooms', [])
  const forgetRooms = (codes) =>
    store(
      'rooms',
      myRooms().filter((r) => !codes.includes(r.code)),
    )
  function rememberRoom(code, key) {
    store('rooms', [{ code, key }, ...myRooms().filter((r) => r.code !== code)].slice(0, 10))
  }
  const errorLine = (message) => (message ? '<p class="wrong">' + message + '</p>' : '')
  // Where the child is between the title and the village, and what they have typed so far.
  let at = { step: 'title', code: '', name: '', pin: '', list: null }
  const go = (step, more) => (at = { ...at, message: '', busy: false, ...more, step })
  const paper = (page, name) =>
    '<a href="https://chubbyedu.com/' +
    (english ? 'en/' : '') +
    page +
    '/" target="_blank" rel="noopener">' +
    name +
    '</a>'
  // Teachers open and make villages here. Children mostly come in by the QR code, past this page.
  const doors = (me) => {
    const last = read('room', null)
    const kept = me?.rooms?.length || myRooms().length
    const own = button('rooms', null, '내 마을 열기', '내 마을 열기', !last && kept ? 'go' : 'plain')
    const made = button(
      'teacher',
      null,
      last || kept ? '새 마을 만들기' : '마을 만들기',
      '마을 만들기',
      last || kept ? 'plain' : 'go',
    )
    if (!last) return kept ? own + made : made + own
    return (
      button(
        'resume',
        null,
        last.teacher ? '이어서 열기' + ' · ' + safe(last.code) : safe(last.name) + '의 집 이어하기',
        safe(last.code) + ' 마을 이어하기',
        'go',
      ) +
      made +
      own
    )
  }
  const who = (me) =>
    !me
      ? ''
      : me.user
        ? svg(UserRound) +
          '<b>' +
          safe(me.user.name) +
          '</b>' +
          button('signOut', LogOut, '로그아웃', '로그아웃')
        : '<span>로그인하면 마을이 계속 저장돼요</span>' +
          button('signIn', UserRound, '선생님 로그인', 'ChubbyEdu 로그인', 'in')
  const title = (me) =>
    '<div class="petals">' +
    '<i></i>'.repeat(9) +
    '</div><h1><img src="' +
    document.documentElement.dataset.logo +
    '" alt="우리 반 마을"></h1><div class="who">' +
    who(me) +
    '</div><div class="start">' +
    doors(me) +
    '</div><nav>' +
    button('join', DoorOpen, '방 코드로 입장', '방 코드로 입장') +
    button('solo', null, '혼자 짓기', '혼자 짓기') +
    button('demo', null, '샘플 마을', '샘플 마을 구경') +
    button('demoPlan', null, '2층 집', '2층 집 샘플') +
    button('language', Languages, otherLanguage(), otherLanguage()) +
    '</nav><p class="legal">' +
    paper('terms', '이용약관') +
    paper('privacy', '개인정보 처리방침') +
    '</p>'
  // One big box per letter over a real input, so a keyboard, a paste and the pad all work.
  const slots = (name, value, extra) =>
    '<label class="slots"><input name="' +
    name +
    '" value="' +
    safe(value) +
    '" autocomplete="off" autocapitalize="characters" spellcheck="false" required ' +
    extra +
    '><span>' +
    cells(value, name === 'pin' ? 4 : 6) +
    '</span></label>'
  // Digits that open a house are hidden from whoever sits beside the child.
  const cells = (value, least = 6, veiled = at.step === 'pin') =>
    Array.from({ length: Math.max(least, value.length) }, (_, i) => {
      const next = i === value.length ? ' class="next"' : ''
      return '<i' + next + '>' + safe(veiled && value[i] ? '●' : (value[i] ?? '')) + '</i>'
    }).join('')
  function type(input) {
    const pin = input.name === 'pin'
    input.value = input.value.toUpperCase().replace(pin ? /\D/g : /[^A-Z0-9]/g, '')
    if (input.name in at) at[input.name] = input.value
    input.nextElementSibling.innerHTML = cells(input.value, pin ? 4 : 6)
  }
  const keypad = (corner) =>
    '<div class="keys">' +
    [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => button('digit:' + n, null, String(n))).join('') +
    corner +
    button('digit:0', null, '0') +
    button('digit:back', Delete, '', '지우기') +
    '</div>'
  const pinSlots = (value = '') =>
    slots('pin', value, 'minlength="4" maxlength="4" aria-label="비밀번호" inputmode="numeric"')
  // Everyone who has a house here. Pressing a name is quicker than writing it, and no slip of a
  // finger makes a second house.
  function whoStep() {
    const { list, locked } = at
    const last = read('room', null)
    const mine = !last?.teacher && last?.code === at.code && list?.some((m) => m.name === last.name)
    return (
      '<div class="roll"><h2>내 이름을 눌러요</h2>' +
      (at.message ? errorLine(at.message) : '<p>' + safe(at.code) + ' 마을</p>') +
      (list
        ? (mine ? button('resume', null, safe(last.name) + '의 집 이어하기', '이어하기', 'go') : '') +
          '<div class="mates">' +
          list.map((m, i) => button('itsMe:' + i, null, '<b>' + safe(m.name) + '</b>', '')).join('') +
          '</div>' +
          (locked || list.length >= plots.length
            ? '<p class="hint">지금은 새 친구가 들어올 수 없어요</p>'
            : button('firstTime', UserRoundPlus, '처음 왔어요', '처음 왔어요', mine ? 'plain' : 'go'))
        : '<div class="mates">' + '<i></i>'.repeat(9) + '</div>') +
      '</div>'
    )
  }
  const pinStep = () =>
    '<form id="pinStep"><h2>' +
    safe(at.name) +
    '의 비밀번호</h2>' +
    (errorLine(at.message) || '<p>숫자 4자리를 눌러요</p>') +
    pinSlots(at.pin) +
    keypad(button('forgot', null, '몰라요', '비밀번호를 잊었어요', 'small')) +
    '<button class="go"' +
    (at.busy ? ' disabled' : '') +
    '>들어가기</button></form>'
  const newPinStep = () =>
    '<form id="newPinStep"><h2>비밀번호를 정해요</h2>' +
    (errorLine(at.message) || '<p>다음에 내 집을 열 때 써요. 잊지 않을 숫자 4자리로!</p>') +
    pinSlots(at.pin) +
    keypad('<span></span>') +
    '<button class="go"' +
    (at.busy ? ' disabled>들어가는 중' : '>이걸로 할래요') +
    '</button></form>'
  const codeStep = () =>
    '<form id="codeForm"><h2>방 코드를 입력하세요</h2>' +
    (errorLine(at.message) || '<p>선생님이 알려준 숫자 6자리예요</p>') +
    slots('code', at.code, 'minlength="4" maxlength="10" aria-label="방 코드" inputmode="numeric"') +
    keypad(button('digit:abc', null, 'ABC', '글자판 열기', 'small')) +
    '<button class="go">다음</button></form>'
  const nameStep = () =>
    '<form id="nameForm"><h2>별명을 알려 주세요</h2>' +
    (errorLine(at.message) || '<p>친구들에게 이 이름으로 보여요</p>') +
    '<input name="name" aria-label="별명" required maxlength="6" autocomplete="off" placeholder="6자까지" value="' +
    safe(at.name) +
    '"><button class="go">다음</button></form>'
  function front(me) {
    const { step } = at
    return (
      '<section class="front at-' +
      step +
      (step === 'pin' || step === 'newPin' ? ' at-code' : '') +
      '">' +
      (step === 'title'
        ? ''
        : button(
            step === 'code' ? 'toTitle' : step === 'who' || !at.list?.length ? 'toCode' : 'toWho',
            ArrowLeft,
            '',
            '뒤로',
            'back',
          )) +
      { title, code: codeStep, who: whoStep, name: nameStep, pin: pinStep, newPin: newPinStep }[step](
        me,
      ) +
      '</section>'
    )
  }
  const modeChoice = (current) =>
    '<fieldset class="choices"><legend>처음 온 학생의 땅</legend>' +
    Object.entries(modeNames)
      .map(
        ([id, [name, about]]) =>
          '<label><input type="radio" name="mode" value="' +
          id +
          '"' +
          (id === current ? ' checked' : '') +
          '><svg viewBox="0 0 100 66" aria-hidden="true">' +
          pictures[id] +
          '</svg><span><b>' +
          name +
          '</b><small>' +
          about +
          '</small></span></label>',
      )
      .join('') +
    '</fieldset>'
  // `me` is undefined while we ask who is signed in, then { user, rooms }.
  const accountBar = (me) =>
    '<div class="account">' +
    (me?.user
      ? svg(UserRound) +
        '<p><b>' +
        safe(me.user.name) +
        ' 선생님으로 로그인했어요</b><small>여는 마을은 내 계정에 저장돼요. 직접 지우거나 탈퇴할 때까지 남아 있어요.</small></p>' +
        button('signOut', LogOut, '로그아웃', '로그아웃', 'soft')
      : svg(CloudUpload) +
        '<p><b>로그인하면 마을이 계속 저장돼요</b><small>어느 기기에서나 다시 열 수 있어요. 로그인하지 않고 연 마을은 90일 동안 안 쓰면 지워져요.</small></p>' +
        button('signIn', null, '로그인', 'ChubbyEdu 로그인', 'primary', me === undefined)) +
    '</div>'
  function villages(me) {
    const kept = me?.rooms ?? []
    const here = myRooms().filter((r) => !kept.some((k) => k.code === r.code))
    if (!kept.length && !here.length)
      return (
        '<div class="nobody"><b>아직 만든 마을이 없어요</b><p>' +
        (me?.user ? '' : '로그인하면 계정에 저장한 마을이 나와요') +
        '</p>' +
        button('teacher', School, '마을 만들기', '마을 만들기', 'primary') +
        '</div>'
      )
    const row = (r, about, extra = '') =>
      '<div class="row village"><span><b>' +
      safe(r.code) +
      '</b><small>' +
      about +
      '</small></span>' +
      extra +
      button('manage:' + safe(r.code), School, '열기', safe(r.code) + ' 마을 관리', 'soft') +
      button('closeVillage:' + safe(r.code), Trash2, '', safe(r.code) + ' 마을 지우기', 'soft drop') +
      '</div>'
    return (
      kept.map((r) => row(r, '학생 ' + r.people + '명')).join('') +
      here
        .map((r) =>
          row(
            r,
            '이 기기에서 연 마을',
            me?.user
              ? button('keep:' + safe(r.code), CloudUpload, '계정에 저장', '계정에 저장', 'soft')
              : '',
          ),
        )
        .join('')
    )
  }
  function teacherForm(message = '', me = undefined, mode = 'pick') {
    modal(
      '마을 만들기',
      accountBar(me) +
        errorLine(message) +
        '<p>학생이 처음 들어왔을 때 집 지을 땅을 어떻게 받을까요?</p><form id="openForm">' +
        modeChoice(mode) +
        '<button class="go">마을 만들기</button></form>',
      'broad',
    )
  }
  function roomsForm(me) {
    modal(
      '내 마을 열기',
      accountBar(me) +
        '<div id="rooms">' +
        villages(me) +
        '</div>' +
        button('keyForm', KeyRound, '관리 코드로 열기', '관리 코드로 열기', 'soft wide'),
      'broad',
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
          (m.gift ? '' : ' · 완성') +
          '</small></span>' +
          (m.pin
            ? button(
                'unpin:' + m.id,
                KeyRound,
                m.pin === 'new' ? '새로 정하는 중' : '비밀번호 초기화',
                m.name + '의 비밀번호 새로 정하기',
                'soft key',
                m.pin === 'new',
              )
            : '<b>' +
              safe(m.code) +
              '</b>' +
              button('unpin:' + m.id, KeyRound, '', m.name + '의 비밀번호 새로 정하기', 'soft')) +
          (m.id === mine
            ? '<em>관리자</em>'
            : button('evict:' + m.id, Trash2, '', m.name + '의 자리 비우기', 'soft')) +
          '</div>',
      )
      .join('')
  async function qr(link) {
    if (!codes.has(link)) {
      const { default: QR } = await import('qrcode')
      codes.set(link, await QR.toDataURL(link, { margin: 1, width: 320 }))
    }
    return codes.get(link)
  }
  // desk: { code, key, link, list, mode, locked }
  async function classroom(desk) {
    modal(
      '우리 반 마을',
      '<div class="desk"><div class="invite"><img alt="입장 QR 코드"><small>방 코드</small><strong>' +
        safe(desk.code) +
        '</strong><div class="row">' +
        button('copyLink', Copy, '초대 링크 복사', '초대 링크 복사', 'soft') +
        button('showKey', KeyRound, '관리 코드', '관리 코드 보기', 'soft') +
        '</div>' +
        (desk.owned
          ? '<p class="kept">' + svg(CircleCheck) + '내 계정에 저장된 마을</p>'
          : button(
              'keep:' + safe(desk.code),
              CloudUpload,
              '내 계정에 저장',
              '내 계정에 저장',
              'soft wide',
            ) + (desk.expires ? '<small>저장하지 않으면 90일 동안 안 쓸 때 지워져요</small>' : '')) +
        modeChoice(desk.mode) +
        button('closeVillage', Trash2, '마을 지우기', '마을 지우기', 'soft wide drop') +
        '</div><div class="roster"><div class="row"><h3>학생 ' +
        desk.list.length +
        '<small> / 30명</small></h3>' +
        button(
          'lock',
          desk.locked ? Lock : LockOpen,
          desk.locked ? '새 학생 막음' : '새 학생 받는 중',
          '새 학생 입장 바꾸기',
          desk.locked ? 'soft shut' : 'soft',
        ) +
        '</div>' +
        (desk.list.length
          ? '<div class="members">' +
            memberRows(desk.list) +
            '</div><p class="hint">비밀번호를 잊은 학생은 초기화해 주세요. 자기 이름을 누르고 새로 정하면 돼요.</p>'
          : '<div class="nobody"><b>아직 아무도 없어요</b><p>QR을 찍거나 방 코드를 입력하면 여기에 나타나요</p></div>') +
        '</div></div>',
      'room',
    )
    const src = await qr(desk.link)
    const img = document.querySelector('.invite img')
    if (img) img.src = src
  }
  function memberList(list, mine) {
    modal(
      '우리 반 관리',
      '<p>비밀번호를 잊은 친구는 초기화해 주세요. 자기 이름을 누르고 새로 정하면 돼요.</p>' +
        memberRows(list, mine),
    )
  }
  // One sign over each plot; placed on screen by the caller. Free plots fly a flag.
  const flag =
    '<svg viewBox="0 0 40 46" aria-hidden="true"><path class="pole" d="M9 44V5"/><path class="cloth" d="M10 6q8-5 14 0t13 0v16q-7 5-13 0t-14 0z"/></svg>'
  const pins = (names, chosen) =>
    '<div id="pins">' +
    plots
      .map((_, i) =>
        names[i]
          ? '<span class="pin" data-pin="' + i + '">' + safe(names[i]) + '</span>'
          : button(
              'claim:' + i,
              null,
              flag,
              plots[i].name + ' 빈 땅',
              'pin' + (i === chosen ? ' on' : ''),
            ).replace('<button', '<button data-pin="' + i + '"'),
      )
      .join('') +
    '</div>'
  function views(i) {
    const { x, z } = plots[i],
      pond = plots[12]
    const list = []
    if (Math.abs(x - riverX(z)) < 14) list.push('강이 보여요')
    if (i !== 12 && Math.hypot(x - pond.x - 1, z - pond.z - 8.5) < 24) list.push('연못 광장 근처')
    if (i % 5 === 0 || i % 5 === 4) list.push('숲이 가까워요')
    if (i === 12) list.push('광장 바로 앞')
    return (list.length ? list : ['조용한 골목']).map((v) => '<i>' + v + '</i>').join('')
  }
  const claimBar = (chosen, free) =>
    chosen === null
      ? '<div class="banner"><b>어디에 집을 지을까요?</b><small>깃발이 꽂힌 빈 땅 ' +
        free +
        '곳</small></div>'
      : '<div class="float claim"><small>내 땅으로</small><b>' +
        plots[chosen].name +
        '</b><p>' +
        views(chosen) +
        '</p><div>' +
        button('unclaim', MapIcon, '지도', '지도로 돌아가기', 'plain') +
        button('settle', null, '여기로 할래요', '여기로 할래요', 'go') +
        '</div></div>'
  return {
    front,
    go,
    at: () => at,
    type,
    slots,
    pinSlots,
    teacherForm,
    roomsForm,
    doors,
    who,
    keyForm,
    classroom,
    qr,
    memberList,
    pins,
    claimBar,
    rememberRoom,
    forgetRooms,
    myRooms,
  }
}
