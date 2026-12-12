#!/usr/bin/env node
import { homedir } from 'node:os'
import path from 'node:path'
import { listCommand } from './commands/list.js'
import { migrateCommand } from './commands/migrate.js'

const USAGE = `pi-to-opencode - migrate pi agent sessions into OpenCode

Usage:
  pi-to-opencode list [--cwd <path>] [--json] [--pi-home <path>]
  pi-to-opencode migrate (<id|file>... | --all | --cwd <path>) [--apply]
                        [--include-system-prompts] [--directory <path>]
                        [--pi-home <path>] [--server <url>]
  pi-to-opencode --help

list shows the pi sessions found under the pi home.
migrate imports the selected sessions into a running OpenCode. Without --apply
it only reports the plan.
`

class UsageError extends Error {}

function takeValue(argv: string[], index: number, flag: string): string {
  const value = argv[index + 1]
  if (value === undefined || value.startsWith('--')) {
    throw new UsageError(`${flag} needs a value`)
  }
  return value
}

function defaultPiHome(): string {
  return path.join(homedir(), '.pi', 'agent', 'sessions')
}

async function runList(argv: string[]): Promise<number> {
  let piHome = defaultPiHome()
  let cwd: string | undefined
  let json = false

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === undefined) break
    if (arg === '--json') {
      json = true
    } else if (arg === '--cwd') {
      cwd = path.resolve(takeValue(argv, index, arg))
      index += 1
    } else if (arg === '--pi-home') {
      piHome = path.resolve(takeValue(argv, index, arg))
      index += 1
    } else {
      throw new UsageError(`unknown list argument: ${arg}`)
    }
  }

  return listCommand(cwd === undefined ? { piHome, json } : { piHome, cwd, json })
}

async function runMigrate(argv: string[]): Promise<number> {
  const ids: string[] = []
  let piHome = defaultPiHome()
  let cwd: string | undefined
  let all = false
  let apply = false
  let includeSystemPrompts = false
  let archiveDirectory: string | undefined
  let server: string | undefined

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === undefined) break
    if (arg === '--all') {
      all = true
    } else if (arg === '--apply') {
      apply = true
    } else if (arg === '--include-system-prompts') {
      includeSystemPrompts = true
    } else if (arg === '--directory') {
      archiveDirectory = path.resolve(takeValue(argv, index, arg))
      index += 1
    } else if (arg === '--cwd') {
      cwd = path.resolve(takeValue(argv, index, arg))
      index += 1
    } else if (arg === '--pi-home') {
      piHome = path.resolve(takeValue(argv, index, arg))
      index += 1
    } else if (arg === '--server') {
      server = takeValue(argv, index, arg)
      index += 1
    } else if (arg.startsWith('--')) {
      throw new UsageError(`unknown migrate argument: ${arg}`)
    } else {
      ids.push(arg)
    }
  }

  if ((ids.length > 0 ? 1 : 0) + (all ? 1 : 0) + (cwd === undefined ? 0 : 1) !== 1) {
    throw new UsageError('choose sessions: pass ids, --all, or --cwd <path>, but only one of them')
  }

  return migrateCommand({
    piHome,
    ...(ids.length > 0 ? { ids } : {}),
    ...(all ? { all } : {}),
    ...(cwd === undefined ? {} : { cwd }),
    ...(server === undefined ? {} : { server }),
    ...(archiveDirectory === undefined ? {} : { archiveDirectory }),
    apply,
    includeSystemPrompts,
  })
}

export async function main(argv: readonly string[]): Promise<number> {
  const args = [...argv]
  const command = args.shift()

  if (command === undefined || command === '--help' || command === '-h') {
    process.stdout.write(USAGE)
    return 0
  }

  try {
    if (command === 'list') return await runList(args)
    if (command === 'migrate') return await runMigrate(args)
    throw new UsageError(`unknown command: ${command}`)
  } catch (error) {
    if (error instanceof UsageError) {
      process.stderr.write(`error: ${error.message}\n\n${USAGE}`)
      return 2
    }
    throw error
  }
}

process.exitCode = await main(process.argv.slice(2))
