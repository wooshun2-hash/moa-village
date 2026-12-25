import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('every button name does one thing', () => {
  const source = readFileSync(new URL('main.js', import.meta.url), 'utf8')
  const body = source.slice(source.indexOf('\nfunction action('), source.indexOf('\nfunction typed('))
  const names = [...body.matchAll(/^    case '([^']+)':/gm)].map((m) => m[1])
  assert.ok(names.length > 50)
  assert.deepEqual(
    names.filter((name, i) => names.indexOf(name) !== i),
    [],
  )
})
