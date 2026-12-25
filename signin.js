// Signing in to ChubbyEdu in a pop-up over the village, so nothing on the screen is lost.
const authority = 'https://auth.chubbyedu.com'
export const site = 'https://village.chubbyedu.com'
// The account is shared among ChubbyEdu addresses only. Elsewhere the teacher is sent to ours.
export const canSignIn = () => location.origin === site || !!import.meta.env?.DEV
export const accountPage = authority + '/account'
export const signOutAt = authority + '/logout'
const channel = 'chubby-signed-in'

const google =
  '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.7l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>'

// Resolves to whether the teacher signed in. `lang` is the language of the page.
export function signIn(lang) {
  const box = document.querySelector('#signin')
  const back = (page) => location.origin + page + '?lang=' + lang
  const at = (path, more) =>
    authority + path + '?' + new URLSearchParams({ lang, return: back('/signed-in.html'), ...more })
  const start = () => {
    box.innerHTML =
      '<button class="x" data-in="close" aria-label="닫기">✕</button><img src="/house.png" alt=""><h2>선생님 로그인</h2>' +
      '<p>ChubbyEdu 계정 하나로 마을을 계속 저장해요</p>' +
      '<button class="google" data-in="google">' +
      google +
      'Google로 로그인</button><button class="mail" data-in="login">이메일로 로그인</button>' +
      '<p class="new">처음인가요? <button data-in="signup">계정 만들기</button></p>'
  }
  const frame = (mode) => {
    const src = at('/embed/login', { parent: location.origin, mode })
    box.innerHTML =
      '<button class="back" data-in="back" aria-label="뒤로">←</button>' +
      '<button class="x" data-in="close" aria-label="닫기">✕</button><iframe title="선생님 로그인"></iframe>'
    box.querySelector('iframe').src = src
  }
  return new Promise((resolve) => {
    const news = new BroadcastChannel(channel)
    const done = (ok) => {
      news.close()
      window.removeEventListener('message', heard)
      box.onclick = box.onclose = null
      box.close()
      box.innerHTML = ''
      resolve(ok)
    }
    const heard = (e) => {
      if (e.origin === authority && e.data?.type === 'chubbyedu:signed-in') done(true)
    }
    news.onmessage = () => done(true)
    window.addEventListener('message', heard)
    box.onclose = () => done(false)
    box.onclick = (e) => {
      const what = e.target === box ? 'close' : e.target.closest('[data-in]')?.dataset.in
      if (what === 'close') done(false)
      else if (what === 'back') start()
      else if (what === 'google') {
        // Google does not open inside another page, so it gets a small window of its own.
        const url = at('/login/google', { direct: '1' })
        const place =
          'popup,width=480,height=680,left=' + (screenX + outerWidth / 2 - 240) + ',top=' + screenY
        if (!window.open(url, 'chubby-google', place))
          location.href = at('/login/google', {
            direct: '1',
            return: back(location.pathname) + '&desk=1',
          })
      } else if (what) frame(what)
    }
    start()
    if (!box.open) box.showModal()
  })
}
