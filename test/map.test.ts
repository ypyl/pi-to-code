import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mapSession } from '../src/pi/map.js'
import { parseSessionText } from '../src/pi/parse.js'
import {
  alphaSession,
  makeTempDir,
  unsupportedSession,
  UNSUPPORTED_ID,
} from './helpers/fixtures.js'

test('maps a pi session to the import shape with order and tool results', async () => {
  const cwd = await makeTempDir('p2o-cwd-')
  const session = parseSessionText('alpha.jsonl', alphaSession(cwd), 0)

  const mapped = mapSession(session, { projectID: 'project_test', sessionID: 'ses_test' })

  assert.equal(mapped.info.id, 'ses_test')
  assert.equal(mapped.info.projectID, 'project_test')
  assert.equal(mapped.info.title, 'Alpha planning')
  assert.equal(mapped.info.location.directory, cwd.replaceAll('\\', '/'))
  assert.deepEqual(mapped.model, { id: 'test-model', providerID: 'test-provider' })
  assert.equal(mapped.info.tokens.input, 15)
  assert.equal(mapped.info.tokens.output, 3)
  assert.equal(mapped.info.cost, 0.031)

  const kinds = mapped.messages.map((message) => message.type)
  assert.deepEqual(kinds, ['user', 'assistant', 'assistant', 'user', 'assistant', 'idle'])

  const second = mapped.messages[1]
  assert.equal(second?.type, 'assistant')
  if (second?.type !== 'assistant') throw new Error('expected assistant')
  assert.deepEqual(
    second.content.map((part) => part.type),
    ['reasoning', 'text', 'tool'],
  )
  const tool = second.content[2]
  if (tool?.type !== 'tool') throw new Error('expected tool')
  const reasoning = second.content[0]
  if (reasoning?.type !== 'reasoning') throw new Error('expected reasoning')
  assert.equal(reasoning.text, 'think one')
  assert.equal(tool.name, 'read')
  assert.equal(tool.state.status, 'completed')
  if (tool.state.status !== 'completed') throw new Error('expected completed')
  assert.equal(tool.state.content[0]?.text, 'file body')

  const userTexts = mapped.messages
    .filter((message) => message.type === 'user')
    .map((message) => message.text)
  assert.deepEqual(userTexts, ['hello alpha', 'second question'])
})

test('counts unsupported content instead of dropping it silently', async () => {
  const cwd = await makeTempDir('p2o-cwd-')
  const session = parseSessionText('unsupported.jsonl', unsupportedSession(cwd), 0)

  const mapped = mapSession(session, { projectID: 'project_test' })

  const pi = mapped.info.metadata?.pi as { sessionID?: string } | undefined
  assert.equal(pi?.sessionID, UNSUPPORTED_ID)
  assert.equal(mapped.unsupported.images, 1)
  assert.equal(mapped.unsupported.systemMessages, 1)
  assert.equal(mapped.unsupported.shellExecutions, 1)
  assert.equal(mapped.unsupported.contextEdits, 1)
  assert.equal(mapped.unsupported.customEntries, 1)
  assert.equal(mapped.unsupported.unknownEntries, 1)
  assert.equal(mapped.unsupported.toolCallsWithoutResult, 1)
})
