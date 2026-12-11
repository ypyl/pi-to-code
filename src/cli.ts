#!/usr/bin/env node
const USAGE = `pi-to-opencode - migrate pi agent sessions into OpenCode

Usage:
  pi-to-opencode --help

This scaffold prints usage only. Commands to list and migrate sessions arrive
in the first feature change.
`

export function main(argv: readonly string[]): number {
  const first = argv[0]
  if (argv.length === 0 || first === '--help' || first === '-h') {
    process.stdout.write(USAGE)
    return 0
  }

  process.stderr.write(`unknown argument: ${first}\n\n${USAGE}`)
  return 2
}

process.exitCode = main(process.argv.slice(2))
