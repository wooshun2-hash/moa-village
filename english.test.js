import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { words } from './english.js'
import { koreanIn } from './english.build.js'
import { translate } from './say.js'
import { items } from './catalog.js'

const ours = readdirSync('.').filter(
  (f) =>
    f.endsWith('.js') &&
    !/\.test\.js$|\.build\.js$|^(english|local|render-.*|vite\.config)\.js$/.test(f),
)
const used = new Set(ours.flatMap((f) => koreanIn(readFileSync(f, 'utf8')).flatMap((s) => s.phrases)))

test('Everything the app says has English, and nothing in the list is left over', () => {
  assert.deepEqual(
    [...used].filter((p) => words[p] === undefined),
    [],
  )
  assert.deepEqual(
    Object.keys(words).filter((p) => !used.has(p)),
    [],
  )
  for (const english of Object.values(words)) assert.doesNotMatch(english, /[ㄱ-ㅎ가-힣<>"]/)
})
test('Names that tell things apart in Korean still do in English', () => {
  const names = new Map()
  for (const { name } of items) {
    const english = translate(words, name)
    assert.ok(!names.has(english) || names.get(english) === name, name + ' and ' + names.get(english))
    names.set(english, name)
  }
})
test('Markup, lists and spaces around the words stay as they are', () => {
  assert.equal(translate(words, '<b title="닫기">찾기</b> '), '<b title="Close">Search</b> ')
  assert.equal(translate(words, '소파|의자'), 'Sofa|Chair')
  assert.equal(translate(words, ' 빈 땅'), ' free plot')
})
