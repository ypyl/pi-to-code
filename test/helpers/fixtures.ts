import { mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

export const ALPHA_ID = '11111111-1111-1111-1111-111111111111'
export const BETA_ID = '22222222-2222-2222-2222-222222222222'
export const MISSING_ID = '33333333-3333-3333-3333-333333333333'
export const UNSUPPORTED_ID = '44444444-4444-4444-4444-444444444444'
export const RICH_ID = '55555555-5555-5555-5555-555555555555'

type Line = Record<string, unknown>

function jsonl(lines: Line[]): string {
  return `${lines.map((line) => JSON.stringify(line)).join('\n')}\n`
}

export function alphaSession(cwd: string): string {
  return jsonl([
    {
      type: 'session',
      version: 3,
      id: ALPHA_ID,
      timestamp: '2026-01-02T03:04:05.000Z',
      cwd,
    },
    {
      type: 'model_change',
      id: 'm1',
      parentId: null,
      timestamp: '2026-01-02T03:04:05.100Z',
      provider: 'test-provider',
      modelId: 'test-model',
    },
    {
      type: 'session_info',
      id: 's1',
      parentId: 'm1',
      timestamp: '2026-01-02T03:04:05.200Z',
      name: 'Alpha planning',
    },
    {
      type: 'message',
      id: 'u1',
      timestamp: '2026-01-02T03:04:06.000Z',
      message: {
        role: 'user',
        content: [{ type: 'text', text: 'hello alpha' }],
        timestamp: 1767323046000,
      },
    },
    {
      type: 'message',
      id: 'a1',
      timestamp: '2026-01-02T03:04:07.000Z',
      message: {
        role: 'assistant',
        content: [
          { type: 'thinking', thinking: 'think one' },
          { type: 'text', text: 'reading the file' },
          { type: 'toolCall', id: 'call_1', name: 'read', arguments: { path: 'a.txt' } },
        ],
        provider: 'test-provider',
        model: 'test-model',
        usage: {
          input: 10,
          output: 2,
          reasoning: 3,
          cacheRead: 1,
          cacheWrite: 0,
          cost: { input: 0.01, output: 0.02, cacheRead: 0.001, cacheWrite: 0 },
        },
        stopReason: 'toolUse',
        timestamp: 1767323047000,
      },
    },
    {
      type: 'message',
      id: 't1',
      timestamp: '2026-01-02T03:04:08.000Z',
      message: {
        role: 'toolResult',
        toolCallId: 'call_1',
        toolName: 'read',
        content: [{ type: 'text', text: 'file body' }],
        timestamp: 1767323048000,
      },
    },
    {
      type: 'message',
      id: 'a2',
      timestamp: '2026-01-02T03:04:09.000Z',
      message: {
        role: 'assistant',
        content: [{ type: 'text', text: 'alpha answer' }],
        provider: 'test-provider',
        model: 'test-model',
        usage: { input: 5, output: 1, reasoning: 0, cacheRead: 0, cacheWrite: 0 },
        stopReason: 'stop',
        timestamp: 1767323049000,
      },
    },
    {
      type: 'message',
      id: 'u2',
      timestamp: '2026-01-02T03:04:10.000Z',
      message: {
        role: 'user',
        content: [{ type: 'text', text: 'second question' }],
        timestamp: 1767323050000,
      },
    },
    {
      type: 'message',
      id: 'a3',
      timestamp: '2026-01-02T03:04:11.000Z',
      message: {
        role: 'assistant',
        content: [{ type: 'text', text: 'second answer' }],
        provider: 'test-provider',
        model: 'test-model',
        stopReason: 'stop',
        timestamp: 1767323051000,
      },
    },
  ])
}

export function betaSession(cwd: string): string {
  return jsonl([
    {
      type: 'session',
      version: 3,
      id: BETA_ID,
      timestamp: '2026-01-03T03:04:05.000Z',
      cwd,
    },
    {
      type: 'message',
      id: 'b1',
      timestamp: '2026-01-03T03:04:06.000Z',
      message: {
        role: 'user',
        content: [{ type: 'text', text: 'beta question' }],
        timestamp: 1767413046000,
      },
    },
    {
      type: 'message',
      id: 'b2',
      timestamp: '2026-01-03T03:04:07.000Z',
      message: {
        role: 'assistant',
        content: [{ type: 'text', text: 'beta answer' }],
        provider: 'test-provider',
        model: 'test-model',
        stopReason: 'stop',
        timestamp: 1767413047000,
      },
    },
  ])
}

export function missingSession(cwd: string): string {
  return jsonl([
    {
      type: 'session',
      version: 3,
      id: MISSING_ID,
      timestamp: '2026-01-04T03:04:05.000Z',
      cwd,
    },
    {
      type: 'message',
      id: 'x1',
      timestamp: '2026-01-04T03:04:06.000Z',
      message: {
        role: 'user',
        content: [{ type: 'text', text: 'gone away' }],
        timestamp: 1767503046000,
      },
    },
  ])
}

export function unsupportedSession(cwd: string): string {
  return jsonl([
    {
      type: 'session',
      version: 3,
      id: UNSUPPORTED_ID,
      timestamp: '2026-01-05T03:04:05.000Z',
      cwd,
    },
    {
      type: 'message',
      id: 'us1',
      timestamp: '2026-01-05T03:04:06.000Z',
      message: {
        role: 'user',
        content: [{ type: 'text', text: 'look at this' }],
        timestamp: 1767593046000,
      },
    },
    {
      type: 'message',
      id: 'as1',
      timestamp: '2026-01-05T03:04:07.000Z',
      message: {
        role: 'assistant',
        content: [
          { type: 'text', text: 'kept text' },
          { type: 'mysteryPart', payload: { a: 1 } },
        ],
        provider: 'test-provider',
        model: 'test-model',
        stopReason: 'stop',
        timestamp: 1767593047000,
      },
    },
    {
      type: 'message',
      id: 'tr1',
      timestamp: '2026-01-05T03:04:08.000Z',
      message: {
        role: 'toolResult',
        toolCallId: 'call_without_owner',
        toolName: 'read',
        content: [{ type: 'text', text: 'orphan result' }],
        timestamp: 1767593048000,
      },
    },
    {
      type: 'context_edit',
      id: 'ce1',
      timestamp: '2026-01-05T03:04:09.000Z',
      targetId: 'as1',
      replacement: 'replacement text',
    },
  ])
}

export function richSession(cwd: string): string {
  return jsonl([
    {
      type: 'session',
      version: 3,
      id: RICH_ID,
      timestamp: '2026-01-06T03:04:05.000Z',
      cwd,
    },
    {
      type: 'message',
      id: 'sys1',
      timestamp: '2026-01-06T03:04:05.100Z',
      message: {
        role: 'system',
        content: '',
        sections: { preamble: 'PI PROMPT SENTINEL', rules: 'be nice' },
      },
    },
    {
      type: 'message',
      id: 'ru1',
      timestamp: '2026-01-06T03:04:06.000Z',
      message: {
        role: 'user',
        content: [
          { type: 'text', text: 'look' },
          { type: 'image', data: 'AAAA', mimeType: 'image/png' },
        ],
        timestamp: 1767678246000,
      },
    },
    {
      type: 'message',
      id: 'ra1',
      timestamp: '2026-01-06T03:04:07.000Z',
      message: {
        role: 'assistant',
        content: [
          { type: 'text', text: 'captured' },
          { type: 'toolCall', id: 'call_img', name: 'screenshot', arguments: {} },
        ],
        provider: 'test-provider',
        model: 'test-model',
        stopReason: 'toolUse',
        timestamp: 1767678247000,
      },
    },
    {
      type: 'message',
      id: 'rt1',
      timestamp: '2026-01-06T03:04:08.000Z',
      message: {
        role: 'toolResult',
        toolCallId: 'call_img',
        toolName: 'screenshot',
        content: [
          { type: 'text', text: 'shot taken' },
          { type: 'image', data: 'BBBB', mimeType: 'image/png' },
        ],
        timestamp: 1767678248000,
      },
    },
    {
      type: 'message',
      id: 'rb1',
      timestamp: '2026-01-06T03:04:09.000Z',
      message: {
        role: 'bashExecution',
        command: 'echo hi',
        output: 'hi\n',
        exitCode: 0,
        cancelled: false,
        truncated: false,
        timestamp: 1767678249000,
      },
    },
    {
      type: 'custom',
      customType: 'pi.bug-report',
      data: { id: 'bug-1' },
      id: 'rc1',
      timestamp: '2026-01-06T03:04:10.000Z',
    },
    { type: 'mystery', id: 'ru2', timestamp: '2026-01-06T03:04:11.000Z', payload: 7 },
    {
      type: 'message',
      id: 'ra_remove',
      timestamp: '2026-01-06T03:04:12.000Z',
      message: {
        role: 'assistant',
        content: [{ type: 'text', text: 'remove me' }],
        provider: 'test-provider',
        model: 'test-model',
        stopReason: 'stop',
        timestamp: 1767678252000,
      },
    },
    {
      type: 'context_edit',
      id: 'rce1',
      timestamp: '2026-01-06T03:04:13.000Z',
      targetId: 'ra_remove',
      replacement: null,
    },
    {
      type: 'message',
      id: 'ra2',
      timestamp: '2026-01-06T03:04:14.000Z',
      message: {
        role: 'assistant',
        content: [{ type: 'text', text: 'done' }],
        provider: 'test-provider',
        model: 'test-model',
        stopReason: 'stop',
        timestamp: 1767678254000,
      },
    },
  ])
}

export async function makePiHome(files: Record<string, string>): Promise<string> {
  const home = await mkdtemp(path.join(tmpdir(), 'p2o-pi-home-'))
  for (const [relative, content] of Object.entries(files)) {
    const target = path.join(home, relative)
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, content, 'utf8')
  }
  return home
}

export async function makeTempDir(prefix: string): Promise<string> {
  return mkdtemp(path.join(tmpdir(), prefix))
}
