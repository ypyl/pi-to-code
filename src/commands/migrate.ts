import { stat } from 'node:fs/promises'
import path from 'node:path'
import { mapSession } from '../pi/map.js'
import { discoverSessions, readSessionFile, sameDirectory } from '../pi/parse.js'
import type { ParsedPiSession } from '../pi/types.js'
import { OpenCodeClient, OpenCodeError } from '../opencode/client.js'

export interface MigrateOptions {
  piHome: string
  ids?: string[]
  all?: boolean
  cwd?: string
  apply: boolean
  includeSystemPrompts?: boolean
  archiveDirectory?: string
  server?: string
}

const LABELS: Record<string, string> = {
  images: 'image',
  contextEdits: 'context edit',
  unknownParts: 'unknown message part',
  orphanToolResults: 'orphan tool result',
}

const EXTRA_LABELS: Record<string, string> = {
  images: 'image',
  shellExecutions: 'shell execution',
  contextEdits: 'context edit',
  notices: 'notice',
  systemPrompts: 'system prompt',
}

function describe(unsupported: Record<string, number>, labels: Record<string, string>): string {
  const parts: string[] = []
  for (const [key, count] of Object.entries(unsupported)) {
    if (count === 0) continue
    const label = labels[key] ?? key
    parts.push(`${count} ${label}${count === 1 ? '' : 's'}`)
  }
  return parts.join(', ')
}

function slash(value: string): string {
  return value.replaceAll('\\', '/')
}

async function resolveSelected(
  options: MigrateOptions,
): Promise<{ selected: ParsedPiSession[]; error?: string }> {
  const { sessions, failures } = await discoverSessions(options.piHome)
  for (const failure of failures) {
    console.error(`cannot read ${failure.file}: ${failure.message}`)
  }

  if (options.ids !== undefined) {
    const selected: ParsedPiSession[] = []
    const unknown: string[] = []
    for (const id of options.ids) {
      const byID = sessions.find((session) => session.id === id)
      if (byID) {
        selected.push(byID)
        continue
      }
      const looksLikeFile = id.endsWith('.jsonl') || id.includes('/') || id.includes('\\')
      if (looksLikeFile) {
        try {
          selected.push(await readSessionFile(path.resolve(id)))
          continue
        } catch {
          /* fall through to unknown */
        }
      }
      unknown.push(id)
    }
    if (unknown.length > 0) {
      return { selected, error: `Unknown pi session: ${unknown.join(', ')}` }
    }
    return { selected }
  }

  if (options.all === true) return { selected: sessions }

  const cwd = options.cwd
  if (cwd !== undefined) {
    return { selected: sessions.filter((session) => sameDirectory(session.cwd, cwd)) }
  }

  return { selected: [], error: 'Choose sessions: pass ids, --all, or --cwd <path>.' }
}

interface Target {
  directory: string
  projectID: string
  archived: boolean
}

async function resolveTarget(
  client: OpenCodeClient,
  session: ParsedPiSession,
  archive: string | undefined,
): Promise<Target | { skip: string }> {
  const original = session.cwd
  let directory: string
  let archived = false

  if (original === '') {
    if (archive === undefined) return { skip: 'no working directory' }
    directory = archive
    archived = true
  } else {
    let exists: boolean
    try {
      exists = (await stat(original)).isDirectory()
    } catch {
      exists = false
    }
    if (!exists) {
      if (archive === undefined) return { skip: `directory is missing: ${original}` }
      directory = archive
      archived = true
    } else {
      directory = original
    }
  }

  if (!archived) {
    if (await client.findImported(slash(directory), session.id)) {
      return { skip: 'already in OpenCode' }
    }
    try {
      return { directory, projectID: await client.projectFor(slash(directory)), archived }
    } catch (error) {
      const missingLocation = error instanceof OpenCodeError && error.status === 404
      if (archive === undefined || !missingLocation) throw error
      directory = archive
      archived = true
    }
  }

  if (await client.findImported(slash(directory), session.id)) {
    return { skip: 'already in OpenCode' }
  }
  return { directory, projectID: await client.projectFor(slash(directory)), archived }
}

export async function migrateCommand(options: MigrateOptions): Promise<number> {
  if (options.archiveDirectory !== undefined) {
    try {
      const info = await stat(options.archiveDirectory)
      if (!info.isDirectory()) throw new Error('not a directory')
    } catch {
      console.error(`Archive directory does not exist: ${options.archiveDirectory}`)
      return 2
    }
  }

  const { selected, error } = await resolveSelected(options)
  if (error !== undefined) {
    console.error(error)
    return 2
  }
  if (selected.length === 0) {
    console.error('No pi sessions matched.')
    return 2
  }

  let client: OpenCodeClient
  try {
    client = await OpenCodeClient.discover(
      options.server === undefined ? {} : { server: options.server },
    )
    await client.info()
  } catch (caught) {
    console.error(caught instanceof Error ? caught.message : String(caught))
    return 1
  }

  let imported = 0
  let skipped = 0
  let failed = 0

  for (const session of selected) {
    const label = `${session.title} (${session.id})`

    try {
      const target = await resolveTarget(client, session, options.archiveDirectory)
      if ('skip' in target) {
        console.log(`skipped  ${label}: ${target.skip}`)
        skipped += 1
        continue
      }

      const mapped = mapSession(session, {
        projectID: target.projectID,
        includeSystemPrompts: options.includeSystemPrompts === true,
        ...(target.archived ? { directory: target.directory } : {}),
      })
      const unsupported = describe(mapped.unsupported, LABELS)
      const extras = describe(mapped.extras, EXTRA_LABELS)
      const suffix = target.archived ? ` (archived at ${target.directory})` : ''

      if (!options.apply) {
        console.log(`would import  ${label}: ${mapped.messages.length} messages${suffix}`)
        if (extras !== '') console.log(`  migrated extras: ${extras}`)
        if (unsupported !== '') console.log(`  not migrated: ${unsupported}`)
        if (mapped.systemPromptsSkipped > 0) {
          console.log(
            `  system prompts available: ${mapped.systemPromptsSkipped} (pass --include-system-prompts)`,
          )
        }
        imported += 1
        continue
      }

      await client.importSession(mapped.info, mapped.messages)
      console.log(`imported  ${label}: ${mapped.messages.length} messages${suffix}`)
      if (extras !== '') console.log(`  migrated extras: ${extras}`)
      if (unsupported !== '') console.log(`  not migrated: ${unsupported}`)
      if (mapped.systemPromptsSkipped > 0) {
        console.log(
          `  system prompts available: ${mapped.systemPromptsSkipped} (pass --include-system-prompts)`,
        )
      }
      imported += 1
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : String(caught)
      console.error(`failed  ${label}: ${message}`)
      failed += 1
    }
  }

  const verb = options.apply ? 'imported' : 'would import'
  console.log(`${verb} ${imported}, skipped ${skipped}, failed ${failed}`)
  return failed > 0 ? 1 : 0
}
