// The app is written in Korean. While it is built, vite.config.js wraps every Korean string in
// `say`, which looks up its English on the English page (english.js) and does nothing elsewhere.
// Markup, the names in a|b|c lists and spaces at the ends stay as they are.
const words = globalThis.english
const phrase = /[^<>"|]*[ㄱ-ㅎ가-힣][^<>"|]*/g
export const phrases = (text) => (text.match(phrase) ?? []).map((part) => part.trim())
export const translate = (words, text) =>
  text.replace(phrase, (part) => {
    const core = part.trim()
    return part.replace(core, () => words[core] ?? core)
  })
export const say = words ? (text) => translate(words, text) : (text) => text
