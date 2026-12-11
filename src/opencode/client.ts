import { spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'
import type { ImportInfo, ImportMessage } from './types.js'

export class OpenCodeError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message)
    this.name = 'OpenCodeError'
  }
}

export interface DiscoverOptions {
  server?: string
  password?: string
}

const LOOPBACK = new Set(['127.0.0.1', 'localhost', '::1'])

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : undefined
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined
}

async function readJsonFile(file: string): Promise<Record<string, unknown> | undefined> {
  try {
    const text = await readFile(file, 'utf8')
    return asRecord(JSON.parse(text))
  } catch {
    return undefined
  }
}

function stateDirectory(): string {
  return process.env.XDG_STATE_HOME ?? path.join(homedir(), '.local', 'state')
}

function configDirectory(): string {
  return process.env.XDG_CONFIG_HOME ?? path.join(homedir(), '.config')
}

function urlFromCli(): string | undefined {
  const result = spawnSync('opencode', ['api', 'get', '/api/info'], {
    encoding: 'utf8',
    timeout: 15_000,
    windowsHide: true,
  })
  if (result.status !== 0 || result.stdout === undefined) return undefined
  try {
    const body = asRecord(JSON.parse(result.stdout))
    const urls = body?.urls
    if (Array.isArray(urls) && typeof urls[0] === 'string') return urls[0]
  } catch {
    return undefined
  }
  return undefined
}

export class OpenCodeClient {
  private constructor(
    private readonly base: string,
    private readonly auth: string,
  ) {}

  static async discover(options: DiscoverOptions = {}): Promise<OpenCodeClient> {
    const state = await readJsonFile(path.join(stateDirectory(), 'opencode', 'service.json'))
    const config = await readJsonFile(path.join(configDirectory(), 'opencode', 'service.json'))

    let server = options.server ?? asString(state?.url)
    if (server === undefined) server = urlFromCli()
    const password =
      options.password ??
      process.env.OPENCODE_PASSWORD ??
      asString(state?.password) ??
      asString(config?.password)

    if (server === undefined) {
      throw new OpenCodeError(
        'OpenCode is not running: no service file and no opencode CLI answered. Start the OpenCode app or pass --server <url>.',
      )
    }
    if (password === undefined) {
      throw new OpenCodeError(
        'No OpenCode service password. Start the OpenCode app so it writes its service file.',
      )
    }

    let url: URL
    try {
      url = new URL(server)
    } catch {
      throw new OpenCodeError(`Invalid server URL: ${server}`)
    }
    const host = url.hostname.replace(/^\[|\]$/g, '')
    if (!LOOPBACK.has(host)) {
      throw new OpenCodeError(
        `Refusing a non-loopback server (${host}). Migration talks only to OpenCode on this machine.`,
      )
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new OpenCodeError(`Unsupported server protocol: ${url.protocol}`)
    }

    const auth = `Basic ${Buffer.from(`opencode:${password}`).toString('base64')}`
    return new OpenCodeClient(url.origin, auth)
  }

  private async request(
    method: 'GET' | 'POST',
    pathname: string,
    body?: unknown,
  ): Promise<unknown> {
    const headers: Record<string, string> = { authorization: this.auth }
    if (body !== undefined) headers['content-type'] = 'application/json'
    let response: Response
    try {
      const init: RequestInit = {
        method,
        headers,
        signal: AbortSignal.timeout(30_000),
      }
      if (body !== undefined) init.body = JSON.stringify(body)
      response = await fetch(this.base + pathname, init)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      throw new OpenCodeError(`Cannot reach OpenCode at ${this.base}: ${message}`)
    }

    const text = await response.text()
    let parsed: unknown
    try {
      parsed = text === '' ? undefined : JSON.parse(text)
    } catch {
      parsed = undefined
    }

    if (!response.ok) {
      const record = asRecord(parsed)
      const message =
        asString(record?.message) ?? asString(record?._tag) ?? `HTTP ${response.status}`
      throw new OpenCodeError(message, response.status)
    }
    return parsed
  }

  async info(): Promise<{ version: string }> {
    const body = asRecord(await this.request('GET', '/api/info'))
    const version = asString(body?.version) ?? 'unknown'
    const [major, minor] = version.split('.').map(Number)
    if (
      major !== undefined &&
      minor !== undefined &&
      Number.isFinite(major) &&
      Number.isFinite(minor)
    ) {
      if (major < 2 || (major === 2 && minor < 5)) {
        throw new OpenCodeError(
          `OpenCode 2.5 or newer is required for session import; the service reports ${version}.`,
        )
      }
    }
    return { version }
  }

  async projectFor(directory: string): Promise<string> {
    const query = new URLSearchParams({ 'location[directory]': directory })
    const body = asRecord(await this.request('GET', `/api/location?${query.toString()}`))
    const project = asRecord(body?.project) ?? asRecord(asRecord(body?.data)?.project)
    const id = asString(project?.id)
    if (id === undefined) {
      throw new OpenCodeError(`OpenCode returned no project for ${directory}`)
    }
    return id
  }

  async findImported(directory: string, piSessionID: string): Promise<boolean> {
    let cursor: string | undefined
    for (let page = 0; page < 100; page += 1) {
      const query = new URLSearchParams({ directory, limit: '100' })
      if (cursor !== undefined) query.set('cursor', cursor)
      const body = asRecord(await this.request('GET', `/api/session?${query.toString()}`))
      const data = body?.data
      if (Array.isArray(data)) {
        for (const item of data) {
          const metadata = asRecord(asRecord(item)?.metadata)
          const pi = asRecord(metadata?.pi)
          if (asString(pi?.sessionID) === piSessionID) return true
        }
      }
      const next = asRecord(body?.cursor)?.next
      cursor = asString(next)
      if (cursor === undefined) return false
    }
    return false
  }

  async importSession(info: ImportInfo, messages: ImportMessage[]): Promise<void> {
    await this.request('POST', '/api/experimental/session/import', {
      info,
      messages,
      location: info.location,
    })
  }
}
