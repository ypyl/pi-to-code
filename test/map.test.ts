import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mapSession } from '../src/pi/map.js'
import { parseSessionText } from '../src/pi/parse.js'
import {
  alphaSession,
  makeTempDir,
  richSession,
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
  const metadata = mapped.info.metadata?.pi as { cwd?: string } | undefined
  assert.equal(metadata?.cwd, cwd)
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
  assert.equal(tool.name, 'read')
  assert.equal(tool.state.status, 'completed')
  if (tool.state.status !== 'completed') throw new Error('expected completed')
  const firstContent = tool.state.content[0]
  if (firstContent?.type !== 'text') throw new Error('expected text content')
  assert.equal(firstContent.text, 'file body')

  const reasoning = second.content[0]
  if (reasoning?.type !== 'reasoning') throw new Error('expected reasoning')
  assert.equal(reasoning.text, 'think one')

  const userTexts = mapped.messages
    .filter((message) => message.type === 'user')
    .map((message) => message.text)
  assert.deepEqual(userTexts, ['hello alpha', 'second question'])
})

test('maps images, shell, context edits, and notices', async () => {
  const cwd = await makeTempDir('p2o-cwd-')
  const session = parseSessionText('rich.jsonl', richSession(cwd), 0)

  const mapped = mapSession(session, {
    projectID: 'project_test',
    includeSystemPrompts: true,
  })

  assert.equal(mapped.systemPromptsSkipped, 0)
  assert.equal(mapped.extras.systemPrompts, 1)
  assert.equal(mapped.extras.images, 2)
  assert.equal(mapped.extras.shellExecutions, 1)
  assert.equal(mapped.extras.contextEdits, 1)
  assert.equal(mapped.extras.notices, 2)

  const kinds = mapped.messages.map((message) => message.type)
  assert.deepEqual(kinds, [
    'system',
    'user',
    'assistant',
    'shell',
    'system',
    'system',
    'assistant',
    'idle',
  ])

  const prompt = mapped.messages[0]
  if (prompt?.type !== 'system') throw new Error('expected system prompt')
  assert.match(prompt.text, /PI PROMPT SENTINEL/)

  const user = mapped.messages[1]
  if (user?.type !== 'user') throw new Error('expected user')
  assert.equal(user.files[0]?.mime, 'image/png')
  assert.equal(user.files[0]?.data, 'AAAA')

  const assistant = mapped.messages[2]
  if (assistant?.type !== 'assistant') throw new Error('expected assistant')
  const tool = assistant.content.find((part) => part.type === 'tool')
  if (tool?.type !== 'tool' || tool.state.status !== 'completed') throw new Error('expected tool')
  const file = tool.state.content.find((item) => item.type === 'file')
  assert.equal(file?.uri, 'data:image/png;base64,BBBB')

  const shell = mapped.messages[3]
  if (shell?.type !== 'shell') throw new Error('expected shell')
  assert.match(shell.id, /^msg_/)
  assert.match(shell.shellID, /^sh_/)
  assert.equal(shell.command, 'echo hi')
  assert.equal(shell.output.output, 'hi\n')

  const texts = JSON.stringify(mapped.messages)
  assert.doesNotMatch(texts, /remove me/)
  assert.match(texts, /pi custom: pi\.bug-report/)
  assert.match(texts, /pi entry: mystery/)
})

test('leaves system prompts out unless asked', async () => {
  const cwd = await makeTempDir('p2o-cwd-')
  const session = parseSessionText('rich.jsonl', richSession(cwd), 0)

  const mapped = mapSession(session, { projectID: 'project_test' })

  assert.equal(mapped.systemPromptsSkipped, 1)
  assert.equal(mapped.extras.systemPrompts, undefined)
  assert.equal(
    mapped.messages.some(
      (message) => message.type === 'system' && message.description === 'pi system prompt',
    ),
    false,
  )
})

test('counts unsupported content instead of dropping it silently', async () => {
  const cwd = await makeTempDir('p2o-cwd-')
  const session = parseSessionText('unsupported.jsonl', unsupportedSession(cwd), 0)

  const mapped = mapSession(session, { projectID: 'project_test' })

  const pi = mapped.info.metadata?.pi as { sessionID?: string } | undefined
  assert.equal(pi?.sessionID, UNSUPPORTED_ID)
  assert.equal(mapped.unsupported.unknownParts, 1)
  assert.equal(mapped.unsupported.contextEdits, 1)
  assert.equal(mapped.unsupported.orphanToolResults, 1)
})
