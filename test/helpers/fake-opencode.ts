import { createServer, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'

interface FakeSession {
  id: string
  metadata?: { pi?: { sessionID?: string } }
}

export interface ImportedBody {
  info: {
    id: string
    projectID: string
    title?: string
    model?: { id: string; providerID: string }
    metadata?: { pi?: { sessionID?: string; cwd?: string } }
    location?: { directory: string }
    [key: string]: unknown
  }
  messages: Array<Record<string, unknown>>
}

export interface FakeOpenCode {
  url: string
  imports: ImportedBody[]
  sessions: FakeSession[]
  close(): Promise<void>
}

async function readBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = []
  for await (const chunk of request) {
    chunks.push(chunk as Buffer)
  }
  return Buffer.concat(chunks).toString('utf8')
}

function send(response: import('node:http').ServerResponse, status: number, body: unknown): void {
  const text = JSON.stringify(body)
  response.writeHead(status, { 'content-type': 'application/json' })
  response.end(text)
}

export async function startFakeOpenCode(
  options: {
    password?: string
    sessions?: FakeSession[]
    version?: string
    missingLocations?: string[]
  } = {},
): Promise<FakeOpenCode> {
  const password = options.password ?? 'test-pass'
  const version = options.version ?? '2.5.1'
  const missingLocations = (options.missingLocations ?? []).map((value) =>
    value.replaceAll('\\', '/'),
  )
  const expected = `Basic ${Buffer.from(`opencode:${password}`).toString('base64')}`
  const imports: ImportedBody[] = []
  const sessions: FakeSession[] = [...(options.sessions ?? [])]

  const server: Server = createServer(async (request, response) => {
    const url = new URL(request.url ?? '/', 'http://127.0.0.1')
    if (request.headers.authorization !== expected) {
      send(response, 401, { _tag: 'UnauthorizedError', message: 'Authentication required' })
      return
    }

    if (request.method === 'GET' && url.pathname === '/api/info') {
      const address = server.address() as AddressInfo
      send(response, 200, { version, urls: [`http://127.0.0.1:${address.port}`] })
      return
    }

    if (request.method === 'GET' && url.pathname === '/api/location') {
      const directory = url.searchParams.get('location[directory]') ?? ''
      if (missingLocations.includes(directory.replaceAll('\\', '/'))) {
        send(response, 404, { _tag: 'LocationNotFoundError', message: 'Location not found' })
        return
      }
      send(response, 200, {
        directory,
        project: { id: 'project_test', directory, canonical: directory },
      })
      return
    }

    if (request.method === 'GET' && url.pathname === '/api/session') {
      send(response, 200, { data: sessions, cursor: { next: null } })
      return
    }

    if (request.method === 'POST' && url.pathname === '/api/experimental/session/import') {
      const body = JSON.parse(await readBody(request)) as ImportedBody
      if (typeof body.info?.id !== 'string' || !body.info.id.startsWith('ses')) {
        send(response, 400, { _tag: 'InvalidRequestError', message: 'bad session id' })
        return
      }
      imports.push(body)
      sessions.push(
        body.info.metadata === undefined
          ? { id: body.info.id }
          : { id: body.info.id, metadata: body.info.metadata },
      )
      send(response, 200, { data: body.info })
      return
    }

    send(response, 404, {
      _tag: 'NotFoundError',
      message: `no route ${request.method} ${url.pathname}`,
    })
  })

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  server.unref()
  const address = server.address() as AddressInfo

  return {
    url: `http://127.0.0.1:${address.port}`,
    imports,
    sessions,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.closeAllConnections()
        server.close((error) => (error ? reject(error) : resolve()))
      }),
  }
}
