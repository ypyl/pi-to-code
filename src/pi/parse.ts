import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import type { DiscoverResult, ParseFailure, ParsedPiSession, PiLine, PiMessage } from './types.js'

function toMillis(value: string | number | undefined): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const parsed = Date.parse(value)
    return Number.isNaN(parsed) ? undefined : parsed
  }
  return undefined
}

function firstLine(text: string): string {
  const line = text.split('\n')[0] ?? ''
  return line.trim()
}

function truncateTitle(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= 80) return clean
  return `${clean.slice(0, 77)}...`
}

function contentText(message: PiMessage): string {
  if (typeof message.content === 'string') return message.content
  if (!Array.isArray(message.content)) return ''
  const parts: string[] = []
  for (const part of message.content) {
    if (part.type === 'text' && typeof part.text === 'string' && part.text.length > 0) {
      parts.push(part.text)
    }
  }
  return parts.join('\n\n')
}

export function parseSessionText(file: string, text: string, mtime: number): ParsedPiSession {
  const lines: PiLine[] = []
  let index = 0
  for (const raw of text.split('\n')) {
    index += 1
    if (raw.trim() === '') continue
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      throw new Error(`line ${index} is not valid JSON`)
    }
    if (typeof parsed !== 'object' || parsed === null) {
      throw new Error(`line ${index} is not an object`)
    }
    lines.push(parsed as PiLine)
  }

  const header = lines.find((line) => line.type === 'session')
  if (!header) throw new Error('no session header')

  const id =
    header.id ?? path.basename(file, '.jsonl').split('_').at(-1) ?? path.basename(file, '.jsonl')
  const cwd = header.cwd ?? ''
  const version = header.version ?? 3

  let createdAt = toMillis(header.timestamp) ?? mtime
  let updatedAt = createdAt
  let title: string | undefined
  let firstUserText: string | undefined
  let messageCount = 0

  for (const line of lines) {
    const time = toMillis(line.timestamp)
    if (time !== undefined && time > updatedAt) updatedAt = time

    if (line.type === 'session_info' && typeof line.name === 'string' && line.name.trim() !== '') {
      title = line.name.trim()
    }

    if (line.type !== 'message' || !line.message) continue
    const message = line.message
    const messageTime = toMillis(message.timestamp)
    if (messageTime !== undefined && messageTime > updatedAt) updatedAt = messageTime
    if (message.role !== 'user' && message.role !== 'assistant') continue
    messageCount += 1
    if (message.role === 'user' && firstUserText === undefined) {
      const text = firstLine(contentText(message))
      if (text !== '') firstUserText = text
    }
  }

  if (createdAt > updatedAt) createdAt = updatedAt
  const fallbackDate = new Date(createdAt).toISOString().slice(0, 10)
  const resolvedTitle = truncateTitle(title ?? firstUserText ?? `pi session ${fallbackDate}`)

  return {
    id,
    file,
    cwd,
    version,
    createdAt,
    updatedAt,
    title: resolvedTitle,
    messageCount,
    lines,
  }
}

export async function readSessionFile(file: string): Promise<ParsedPiSession> {
  // shortcut: reads the whole session file, switch to a line stream when a session grows past ~10 MB.
  const [text, info] = await Promise.all([readFile(file, 'utf8'), stat(file)])
  return parseSessionText(file, text, info.mtimeMs)
}

export function sameDirectory(left: string, right: string): boolean {
  const normalize = (value: string): string => {
    const slashed = value.replaceAll('\\', '/').replace(/\/+$/, '')
    return process.platform === 'win32' ? slashed.toLowerCase() : slashed
  }
  return normalize(left) === normalize(right)
}

async function findSessionFiles(directory: string): Promise<string[]> {
  const found: string[] = []
  const entries = await readdir(directory, { withFileTypes: true })
  for (const entry of entries) {
    const full = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      found.push(...(await findSessionFiles(full)))
    } else if (entry.isFile() && entry.name.endsWith('.jsonl')) {
      found.push(full)
    }
  }
  return found
}

export async function discoverSessions(
  piHome: string,
  cwdFilter?: string,
): Promise<DiscoverResult> {
  const sessions: ParsedPiSession[] = []
  const failures: ParseFailure[] = []
  let files: string[]
  try {
    files = await findSessionFiles(piHome)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return { sessions, failures: [{ file: piHome, message }] }
  }

  for (const file of files) {
    try {
      const session = await readSessionFile(file)
      if (cwdFilter !== undefined && !sameDirectory(session.cwd, cwdFilter)) continue
      sessions.push(session)
    } catch (error) {
      failures.push({ file, message: error instanceof Error ? error.message : String(error) })
    }
  }

  sessions.sort((left, right) => right.updatedAt - left.updatedAt)
  return { sessions, failures }
}
