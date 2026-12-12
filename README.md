# pi-to-opencode

[![npm version](https://img.shields.io/npm/v/pi-to-opencode.svg)](https://www.npmjs.com/package/pi-to-opencode)

A console app that migrates pi agent sessions into OpenCode, so a machine that
moves from one agent to the other keeps its coding history in one place.

For pi users who switch to OpenCode and want their past conversations to arrive
with them. It is a migration tool, not a session viewer, not a sync service, and
not a replacement for either agent.

## Requirements

- Node.js 22.20 or newer
- OpenCode 2.5 or newer, running on the same machine

## Install

```sh
npx pi-to-opencode list
npx pi-to-opencode migrate --cwd "C:\path\to\project"
npx pi-to-opencode migrate --cwd "C:\path\to\project" --apply
```

The package is published as
[`pi-to-opencode`](https://www.npmjs.com/package/pi-to-opencode) on npm. Install
it globally if you use it often:

```sh
npm install -g pi-to-opencode
pi-to-opencode list
```

Pin a version when you want a fixed one: `npx pi-to-opencode@0.1.3 list`.

The tool imports through OpenCode's local HTTP API. It never writes OpenCode's
database and never changes a pi file.

## Run from a clone

```sh
npm ci
npm run build
```

List the pi sessions it can see:

```sh
npm start -- list
npm start -- list --cwd "C:\path\to\project"
npm start -- list --json
```

Migrate is a dry run until you add `--apply`:

```sh
npm start -- migrate --cwd "C:\path\to\project"
npm start -- migrate --cwd "C:\path\to\project" --apply
npm start -- migrate 01a25fa6-21f9-73b5-ad79-6e0d9de52ab4 --apply
npm start -- migrate --all --apply
npm start -- migrate --all --apply --directory "C:\Users\ypyl\pi-archive"
```

A session whose working directory no longer exists is skipped by default. With
`--directory <path>`, it is imported into that existing directory instead, and
the original path is recorded with the session. The same fallback covers a
directory OpenCode cannot resolve.

The dry run prints each session as `would import` or `skipped`, with the reason
and a count of content it cannot carry over. Apply does the same work and writes
the sessions into OpenCode. Imported sessions are skipped on the next run.

`--server <url>` points at a different OpenCode instance on the same machine;
the service password is read from OpenCode's own state file.

## What is migrated

User and assistant text, model reasoning, tool calls with their results, images
you attached or a tool returned, shell commands you ran directly, the session
title, the start time, and the model on each assistant message.

Context edits that removed a message are applied, so removed content stays
removed. Custom entries and unrecognized entry types are kept as session
notices. pi system prompts are preserved as notices only with
`--include-system-prompts`, because they are large and OpenCode already supplies
its own.

Only unrecognized message parts and context edits the tool cannot apply are
reported as not migrated.

## Develop

```sh
npm run lint       # ESLint and Prettier
npm run build      # tsc into dist/
npm test           # build, then node:test on dist/test
npm run typecheck  # tsc --noEmit
```

The tests use synthetic JSONL fixtures and a fake OpenCode server. They never
touch a real session store.

## Data and privacy

Session transcripts are personal data. The tool runs locally, reads and writes
only on this machine, refuses a non-loopback server, and never puts session
content in the repository or a log. Progress lines show session titles; message
bodies stay in the transcript.

## Project documents

- `AGENTS.md`: the operating contract and the commands.
- `ARCHITECTURE.md`: the shape of the running system.
- `adr/`: durable decisions.
- `openspec/specs/`: observable behavior.
- `CONVENTIONS.md`: how the code is written.
