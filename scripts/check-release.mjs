#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import path from 'node:path'

const tag = process.argv[2]
const root = process.argv[3] ?? process.cwd()
const match = /^pi-to-opencode-v(\d+\.\d+\.\d+)$/.exec(tag ?? '')

if (match === null) {
  console.error(`Release tag must look like pi-to-opencode-v1.2.3, got ${tag ?? '(none)'}`)
  process.exit(1)
}

const version = match[1]
let changelog
try {
  changelog = readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8')
} catch {
  console.error(`No CHANGELOG.md under ${root}`)
  process.exit(1)
}

const heading = `## pi-to-opencode-v${version}`
if (!changelog.split('\n').includes(heading)) {
  console.error(`CHANGELOG.md has no "${heading}" heading`)
  process.exit(1)
}

console.log(version)
