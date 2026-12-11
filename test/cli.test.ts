import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../src/cli.js', import.meta.url))

function run(args: string[]) {
  return spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' })
}

test('--help prints usage and exits 0', () => {
  const result = run(['--help'])

  assert.equal(result.status, 0)
  assert.match(result.stdout, /Usage:/)
  assert.equal(result.stderr, '')
})

test('-h prints usage and exits 0', () => {
  const result = run(['-h'])

  assert.equal(result.status, 0)
  assert.match(result.stdout, /Usage:/)
})

test('no arguments prints usage and exits 0', () => {
  const result = run([])

  assert.equal(result.status, 0)
  assert.match(result.stdout, /Usage:/)
})

test('an unknown argument exits 2 and names the argument', () => {
  const result = run(['migrate'])

  assert.equal(result.status, 2)
  assert.match(result.stderr, /unknown argument: migrate/)
  assert.match(result.stderr, /Usage:/)
})
