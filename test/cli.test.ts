import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  ALPHA_ID,
  MISSING_ID,
  RICH_ID,
  UNSUPPORTED_ID,
  alphaSession,
  betaSession,
  makePiHome,
  makeTempDir,
  missingSession,
  richSession,
  unsupportedSession,
} from './helpers/fixtures.js'
import { startFakeOpenCode, type FakeOpenCode } from './helpers/fake-opencode.js'

const cli = fileURLToPath(new URL('../src/cli.js', import.meta.url))

interface Message {
  type: string
  text?: string
  description?: string
  model?: { id: string; providerID: string }
  files?: Array<{ data?: string; mime?: string; name?: string }>
  command?: string
  output?: { output?: string }
  content?: Array<{
    type: string
    text?: string
    name?: string
    uri?: string
    mime?: string
    state?: { status: string; content?: Array<{ text?: string; uri?: string; mime?: string }> }
  }>
}

async function emptyState(): Promise<string> {
  return mkdtemp(path.join(tmpdir(), 'p2o-state-'))
}

async function stateFor(url: string, password = 'test-pass'): Promise<string> {
  const home = await emptyState()
  await mkdir(path.join(home, 'opencode'), { recursive: true })
  await writeFile(path.join(home, 'opencode', 'service.json'), JSON.stringify({ url, password }))
  return home
}

function run(
  args: string[],
  stateHome: string,
): Promise<{ status: number | null; stdout: string; stderr: string }> {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    XDG_STATE_HOME: stateHome,
    XDG_CONFIG_HOME: stateHome,
  }
  delete env.OPENCODE_PASSWORD
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, ...args], { env })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString()
    })
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString()
    })
    child.on('error', reject)
    child.on('close', (status) => resolve({ status, stdout, stderr }))
  })
}

async function standardHome() {
  const alpha = await makeTempDir('p2o-alpha-')
  const beta = await makeTempDir('p2o-beta-')
  const home = await makePiHome({
    '--alpha--/2026-01-02_alpha.jsonl': alphaSession(alpha),
    '--beta--/2026-01-03_beta.jsonl': betaSession(beta),
  })
  return { home, alpha, beta }
}

async function richHome() {
  const cwd = await makeTempDir('p2o-rich-')
  const home = await makePiHome({ '--rich--/rich.jsonl': richSession(cwd) })
  return { home, cwd }
}

function importedMessages(fake: FakeOpenCode, index = 0): Message[] {
  return fake.imports[index]!.messages as unknown as Message[]
}

test('--help prints usage and exits 0', async () => {
  const result = await run(['--help'], await emptyState())

  assert.equal(result.status, 0)
  assert.match(result.stdout, /Usage:/)
  assert.match(result.stdout, /migrate/)
})

test('an unknown command exits 2', async () => {
  const result = await run(['teleport'], await emptyState())

  assert.equal(result.status, 2)
  assert.match(result.stderr, /unknown command: teleport/)
})

test('List shows sessions from more than one project', async () => {
  const { home } = await standardHome()

  const result = await run(['list', '--pi-home', home], await emptyState())

  assert.equal(result.status, 0)
  assert.match(result.stdout, /Alpha planning/)
  assert.match(result.stdout, /beta question/)
})

test('List filters to one working directory', async () => {
  const { home, alpha } = await standardHome()

  const result = await run(['list', '--pi-home', home, '--cwd', alpha], await emptyState())

  assert.equal(result.status, 0)
  assert.match(result.stdout, /Alpha planning/)
  assert.doesNotMatch(result.stdout, /beta question/)
})

test('List prints JSON on request', async () => {
  const { home } = await standardHome()

  const result = await run(['list', '--pi-home', home, '--json'], await emptyState())

  assert.equal(result.status, 0)
  const rows = JSON.parse(result.stdout) as Array<{ id: string; title: string }>
  assert.equal(rows.length, 2)
  assert.ok(rows.some((row) => row.title === 'Alpha planning'))
})

test('Dry run reports the plan and writes nothing', async () => {
  const { home } = await standardHome()
  const fake = await startFakeOpenCode()
  const state = await stateFor(fake.url)

  const result = await run(['migrate', ALPHA_ID, '--pi-home', home, '--server', fake.url], state)

  assert.equal(result.status, 0)
  assert.match(result.stdout, /would import/)
  assert.equal(fake.imports.length, 0)
  await fake.close()
})

test('Migration imports the named sessions only', async () => {
  const { home } = await standardHome()
  const fake = await startFakeOpenCode()
  const state = await stateFor(fake.url)

  const result = await run(
    ['migrate', ALPHA_ID, '--apply', '--pi-home', home, '--server', fake.url],
    state,
  )

  assert.equal(result.status, 0)
  assert.equal(fake.imports.length, 1)
  assert.equal(fake.imports[0]!.info.title, 'Alpha planning')
  await fake.close()
})

test('A migrated conversation keeps its messages in order', async () => {
  const { home } = await standardHome()
  const fake = await startFakeOpenCode()
  const state = await stateFor(fake.url)

  await run(['migrate', ALPHA_ID, '--apply', '--pi-home', home, '--server', fake.url], state)

  const texts: string[] = []
  for (const message of importedMessages(fake)) {
    if (message.type === 'user' && message.text !== undefined) texts.push(message.text)
    if (message.type === 'assistant') {
      for (const part of message.content ?? []) {
        if (part.type === 'text' && part.text !== undefined) texts.push(part.text)
      }
    }
  }
  assert.deepEqual(texts, [
    'hello alpha',
    'reading the file',
    'alpha answer',
    'second question',
    'second answer',
  ])
  await fake.close()
})

test('Tool results stay with their calls', async () => {
  const { home } = await standardHome()
  const fake = await startFakeOpenCode()
  const state = await stateFor(fake.url)

  await run(['migrate', ALPHA_ID, '--apply', '--pi-home', home, '--server', fake.url], state)

  const tool = importedMessages(fake)
    .flatMap((message) => message.content ?? [])
    .find((part) => part.type === 'tool')

  assert.ok(tool)
  assert.equal(tool.name, 'read')
  assert.equal(tool.state?.status, 'completed')
  assert.equal(tool.state?.content?.[0]?.text, 'file body')
  await fake.close()
})

test('The imported session keeps its title and model', async () => {
  const { home } = await standardHome()
  const fake = await startFakeOpenCode()
  const state = await stateFor(fake.url)

  await run(['migrate', ALPHA_ID, '--apply', '--pi-home', home, '--server', fake.url], state)

  assert.equal(fake.imports[0]!.info.title, 'Alpha planning')
  const assistant = importedMessages(fake).find((message) => message.type === 'assistant')
  assert.deepEqual(assistant?.model, { id: 'test-model', providerID: 'test-provider' })
  await fake.close()
})

test('Second migration skips a known session', async () => {
  const { home } = await standardHome()
  const fake = await startFakeOpenCode()
  const state = await stateFor(fake.url)
  const args = ['migrate', ALPHA_ID, '--apply', '--pi-home', home, '--server', fake.url]

  const first = await run(args, state)
  const second = await run(args, state)

  assert.equal(first.status, 0)
  assert.equal(second.status, 0)
  assert.equal(fake.imports.length, 1)
  assert.match(second.stdout, /already in OpenCode/)
  await fake.close()
})

test('A session without its directory is archived', async () => {
  const gone = path.join(tmpdir(), `p2o-gone-${Date.now()}-${Math.random().toString(36)}`)
  const home = await makePiHome({ '--gone--/gone.jsonl': missingSession(gone) })
  const archive = await makeTempDir('p2o-archive-')
  const fake = await startFakeOpenCode()
  const state = await stateFor(fake.url)
  const args = [
    'migrate',
    MISSING_ID,
    '--apply',
    '--directory',
    archive,
    '--pi-home',
    home,
    '--server',
    fake.url,
  ]

  const result = await run(args, state)
  const second = await run(args, state)

  assert.equal(result.status, 0)
  assert.match(result.stdout, /archived at/)
  assert.equal(fake.imports.length, 1)
  assert.equal(fake.imports[0]!.info.location?.directory, archive.replaceAll('\\', '/'))
  assert.equal(fake.imports[0]!.info.metadata?.pi?.cwd, gone)
  assert.match(second.stdout, /already in OpenCode/)
  await fake.close()
})

test('A location OpenCode cannot resolve is archived too', async () => {
  const { home, alpha } = await standardHome()
  const archive = await makeTempDir('p2o-archive-')
  const fake = await startFakeOpenCode({ missingLocations: [alpha] })
  const state = await stateFor(fake.url)

  const result = await run(
    [
      'migrate',
      ALPHA_ID,
      '--apply',
      '--directory',
      archive,
      '--pi-home',
      home,
      '--server',
      fake.url,
    ],
    state,
  )

  assert.equal(result.status, 0)
  assert.equal(fake.imports.length, 1)
  assert.equal(fake.imports[0]!.info.location?.directory, archive.replaceAll('\\', '/'))
  await fake.close()
})

test('The archive directory must exist', async () => {
  const gone = path.join(tmpdir(), `p2o-gone-${Date.now()}-${Math.random().toString(36)}`)
  const home = await makePiHome({ '--gone--/gone.jsonl': missingSession(gone) })
  const fake = await startFakeOpenCode()
  const state = await stateFor(fake.url)
  const missingArchive = path.join(tmpdir(), `p2o-no-archive-${Date.now()}`)

  const result = await run(
    [
      'migrate',
      MISSING_ID,
      '--apply',
      '--directory',
      missingArchive,
      '--pi-home',
      home,
      '--server',
      fake.url,
    ],
    state,
  )

  assert.equal(result.status, 2)
  assert.match(result.stderr, /Archive directory does not exist/)
  assert.equal(fake.imports.length, 0)
  await fake.close()
})

test('A missing working directory is skipped', async () => {
  const gone = path.join(tmpdir(), `p2o-gone-${Date.now()}-${Math.random().toString(36)}`)
  const home = await makePiHome({ '--gone--/gone.jsonl': missingSession(gone) })
  const fake = await startFakeOpenCode()
  const state = await stateFor(fake.url)

  const result = await run(['migrate', '--all', '--pi-home', home, '--server', fake.url], state)

  assert.equal(result.status, 0)
  assert.match(result.stdout, /directory is missing/)
  assert.equal(fake.imports.length, 0)
  await fake.close()
})

test('Unreachable OpenCode stops the run', async () => {
  const { home } = await standardHome()
  const state = await stateFor('http://127.0.0.1:1')

  const result = await run(
    ['migrate', ALPHA_ID, '--apply', '--pi-home', home, '--server', 'http://127.0.0.1:1'],
    state,
  )

  assert.equal(result.status, 1)
  assert.match(result.stderr, /Cannot reach OpenCode/)
})

test('Images arrive with their messages', async () => {
  const { home } = await richHome()
  const fake = await startFakeOpenCode()
  const state = await stateFor(fake.url)

  await run(['migrate', RICH_ID, '--apply', '--pi-home', home, '--server', fake.url], state)

  const messages = importedMessages(fake)
  const user = messages.find((message) => message.type === 'user')
  assert.equal(user?.files?.[0]?.mime, 'image/png')
  assert.equal(user?.files?.[0]?.data, 'AAAA')
  const file = messages
    .flatMap((message) => message.content ?? [])
    .flatMap((part) => part.state?.content ?? [])
    .find((item) => item.uri !== undefined)
  assert.equal(file?.uri, 'data:image/png;base64,BBBB')
  await fake.close()
})

test('Shell commands arrive as shell steps', async () => {
  const { home } = await richHome()
  const fake = await startFakeOpenCode()
  const state = await stateFor(fake.url)

  await run(['migrate', RICH_ID, '--apply', '--pi-home', home, '--server', fake.url], state)

  const shell = importedMessages(fake).find((message) => message.type === 'shell')
  assert.equal(shell?.command, 'echo hi')
  assert.equal(shell?.output?.output, 'hi\n')
  await fake.close()
})

test('A removed message stays removed', async () => {
  const { home } = await richHome()
  const fake = await startFakeOpenCode()
  const state = await stateFor(fake.url)

  await run(['migrate', RICH_ID, '--apply', '--pi-home', home, '--server', fake.url], state)

  assert.doesNotMatch(JSON.stringify(importedMessages(fake)), /remove me/)
  await fake.close()
})

test('Session events are preserved as notices', async () => {
  const { home } = await richHome()
  const fake = await startFakeOpenCode()
  const state = await stateFor(fake.url)

  await run(['migrate', RICH_ID, '--apply', '--pi-home', home, '--server', fake.url], state)

  const notices = importedMessages(fake).filter((message) => message.type === 'system')
  assert.ok(notices.some((notice) => notice.description === 'pi custom: pi.bug-report'))
  assert.ok(notices.some((notice) => notice.description === 'pi entry: mystery'))
  await fake.close()
})

test('System prompts are preserved on request', async () => {
  const { home } = await richHome()
  const fake = await startFakeOpenCode()
  const state = await stateFor(fake.url)

  await run(
    [
      'migrate',
      RICH_ID,
      '--apply',
      '--include-system-prompts',
      '--pi-home',
      home,
      '--server',
      fake.url,
    ],
    state,
  )

  const prompt = importedMessages(fake).find(
    (message) => message.type === 'system' && message.description === 'pi system prompt',
  )
  assert.match(prompt?.text ?? '', /PI PROMPT SENTINEL/)
  await fake.close()
})

test('Unsupported content is counted and reported', async () => {
  const cwd = await makeTempDir('p2o-cwd-')
  const home = await makePiHome({ '--mix--/mix.jsonl': unsupportedSession(cwd) })
  const fake = await startFakeOpenCode()
  const state = await stateFor(fake.url)

  const result = await run(
    ['migrate', UNSUPPORTED_ID, '--apply', '--pi-home', home, '--server', fake.url],
    state,
  )

  assert.equal(result.status, 0)
  assert.match(result.stdout, /not migrated:/)
  assert.match(result.stdout, /unknown message part/)
  assert.match(result.stdout, /context edit/)
  assert.match(result.stdout, /orphan tool result/)
  assert.equal(fake.imports.length, 1)
  await fake.close()
})

test('An OpenCode older than 2.5 is refused before import', async () => {
  const { home } = await standardHome()
  const fake = await startFakeOpenCode({ version: '2.4.0' })
  const state = await stateFor(fake.url)

  const result = await run(
    ['migrate', ALPHA_ID, '--apply', '--pi-home', home, '--server', fake.url],
    state,
  )

  assert.equal(result.status, 1)
  assert.match(result.stderr, /2\.5 or newer/)
  assert.equal(fake.imports.length, 0)
  await fake.close()
})

test('Migration leaves the pi session file unchanged', async () => {
  const { home } = await standardHome()
  const fake = await startFakeOpenCode()
  const state = await stateFor(fake.url)
  const file = path.join(home, '--alpha--', '2026-01-02_alpha.jsonl')
  const before = await readFile(file)

  const result = await run(
    ['migrate', ALPHA_ID, '--apply', '--pi-home', home, '--server', fake.url],
    state,
  )

  assert.equal(result.status, 0)
  assert.deepEqual(await readFile(file), before)
  await fake.close()
})
