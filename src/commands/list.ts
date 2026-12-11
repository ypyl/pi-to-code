import { discoverSessions } from '../pi/parse.js'

export interface ListOptions {
  piHome: string
  cwd?: string
  json: boolean
}

function formatDate(milliseconds: number): string {
  return new Date(milliseconds).toISOString().slice(0, 16).replace('T', ' ')
}

export async function listCommand(options: ListOptions): Promise<number> {
  const { sessions, failures } = await discoverSessions(options.piHome, options.cwd)
  for (const failure of failures) {
    console.error(`cannot read ${failure.file}: ${failure.message}`)
  }

  if (options.json) {
    const rows = sessions.map((session) => ({
      id: session.id,
      file: session.file,
      cwd: session.cwd,
      title: session.title,
      createdAt: new Date(session.createdAt).toISOString(),
      updatedAt: new Date(session.updatedAt).toISOString(),
      messageCount: session.messageCount,
    }))
    console.log(JSON.stringify(rows, null, 2))
    return 0
  }

  if (sessions.length === 0) {
    console.log('No pi sessions found.')
    return 0
  }

  for (const session of sessions) {
    console.log(`${formatDate(session.updatedAt)}  ${session.id}  ${session.messageCount} messages`)
    console.log(`  ${session.cwd}`)
    console.log(`  ${session.title}`)
  }
  return 0
}
