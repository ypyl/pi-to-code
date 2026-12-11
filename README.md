# pi-to-opencode

A console app that migrates pi agent sessions into OpenCode, so a machine that
moves from one agent to the other keeps its coding history in one place.

For pi users who switch to OpenCode and want their past conversations to arrive
with them. It is a migration tool, not a session viewer, not a sync service, and
not a replacement for either agent.

## Status

Scaffold only. The app prints usage; listing and migration commands arrive in
the first feature change.

## Requirements

- Node.js 22.20 or newer
- npm

## Run from a clone

```sh
npm ci
npm run build
npm start -- --help
```

## Develop

```sh
npm run lint       # ESLint and Prettier
npm run build      # tsc into dist/
npm test           # build, then node:test on dist/test
npm run typecheck  # tsc --noEmit
```

## How it will work

pi stores each session as a JSONL transcript under `~/.pi/agent/sessions/`.
OpenCode keeps its history in its local application data. The tool will read a
pi transcript and write a matching OpenCode session through a small storage
adapter, after a dry run shows exactly what would be created.

## Data and privacy

Session transcripts are personal data. The tool runs locally, reads and writes
only on this machine, and never puts session content in the repository, a log,
or an error message. The migration change adds a backup of the target store and
refuses to overwrite an existing session.

## Project documents

- `AGENTS.md`: the operating contract and the commands.
- `adr/`: durable decisions, starting with the stack.
- `openspec/specs/`: observable behavior, once the first feature change lands.
- `CONVENTIONS.md`: how the code is written.
