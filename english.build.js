import { parseAst } from 'vite'
import { phrases } from './say.js'

const korean = /[ㄱ-ㅎ가-힣]/
// Every Korean string of a file, with where it stands.
export function koreanIn(code) {
  const found = []
  const walk = (node, parent) => {
    if (Array.isArray(node)) return node.forEach((n) => walk(n, parent))
    if (!node || typeof node !== 'object') return
    const text = node.type === 'Literal' ? node.value : node.type === 'Identifier' ? node.name : ''
    const key = parent?.type === 'Property' && parent.key === node && !parent.computed
    if (typeof text === 'string' && korean.test(text) && (node.type === 'Literal' || key))
      found.push({ text, start: node.start, end: node.end, key, phrases: phrases(text) })
    if (node.type === 'TemplateElement' && korean.test(node.value.raw))
      throw Error('Korean in a template cannot be translated: ' + node.value.raw)
    for (const k in node) if (k !== 'type') walk(node[k], node)
  }
  walk(parseAst(code), null)
  return found.sort((a, b) => a.start - b.start)
}
// Wraps the Korean strings of our own files in `say`.
export const speakEnglish = () => ({
  name: 'speak-english',
  enforce: 'pre',
  applyToEnvironment: (environment) => environment.name === 'client',
  transform(code, id) {
    const file = id.split('?')[0]
    if (!file.endsWith('.js') || /node_modules|english\.js$/.test(file) || !korean.test(code)) return
    let out = '',
      at = 0
    for (const { text, start, end, key } of koreanIn(code)) {
      const call = '__say(' + JSON.stringify(text) + ')'
      out += code.slice(at, start) + (key ? '[' + call + ']' : call)
      at = end
    }
    if (!at) return
    return { code: "import { say as __say } from '/say.js';" + out + code.slice(at), map: null }
  },
})
