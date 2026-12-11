import assert from 'node:assert/strict'
import { test } from 'node:test'
import { alphaSession, betaSession, makePiHome, makeTempDir } from './helpers/fixtures.js'
import { discoverSessions, parseSessionText, sameDirectory } from '../src/pi/parse.js'

test('parses a pi session into its header, title, and message count', async () => {
  const cwd = await makeTempDir('p2o-cwd-')
  const home = await makePiHome({ '--alpha--/alpha.jsonl': alphaSession(cwd) })

  const { sessions, failures } = await discoverSessions(home)

  assert.equal(failures.length, 0)
  assert.equal(sessions.length, 1)
  const session = sessions[0]!
  assert.equal(session.id, '11111111-1111-1111-1111-111111111111')
  assert.equal(session.cwd, cwd)
  assert.equal(session.title, 'Alpha planning')
  assert.equal(session.messageCount, 5)
  assert.equal(session.version, 3)
})

test('The newest session comes first', async () => {
  const alpha = await makeTempDir('p2o-alpha-')
  const beta = await makeTempDir('p2o-beta-')
  const home = await makePiHome({
    '--alpha--/alpha.jsonl': alphaSession(alpha),
    '--beta--/beta.jsonl': betaSession(beta),
  })

  const { sessions } = await discoverSessions(home)

  assert.equal(sessions.length, 2)
  assert.equal(sessions[0]!.id, '22222222-2222-2222-2222-222222222222')
  assert.equal(sessions[1]!.title, 'Alpha planning')
})

test('a directory filter keeps only matching sessions', async () => {
  const alpha = await makeTempDir('p2o-alpha-')
  const beta = await makeTempDir('p2o-beta-')
  const home = await makePiHome({
    '--alpha--/alpha.jsonl': alphaSession(alpha),
    '--beta--/beta.jsonl': betaSession(beta),
  })

  const { sessions } = await discoverSessions(home, alpha)

  assert.equal(sessions.length, 1)
  assert.equal(sessions[0]!.cwd, alpha)
})

test('compares Windows paths without case or separator sensitivity', () => {
  assert.equal(sameDirectory('C:\\Work\\Alpha', 'c:/work/alpha/'), process.platform === 'win32')
})

test('reports a corrupt session file without failing the rest', async () => {
  const cwd = await makeTempDir('p2o-cwd-')
  const home = await makePiHome({
    '--alpha--/alpha.jsonl': alphaSession(cwd),
    '--broken--/broken.jsonl': '{not json}\n',
  })

  const { sessions, failures } = await discoverSessions(home)

  assert.equal(sessions.length, 1)
  assert.equal(failures.length, 1)
  assert.match(failures[0]!.message, /not valid JSON/)
})

test('rejects a file without a session header', () => {
  assert.throws(
    () => parseSessionText('plain.jsonl', '{"type":"message"}\n', 0),
    /no session header/,
  )
})
