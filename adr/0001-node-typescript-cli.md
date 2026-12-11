# 0001 Node and TypeScript for the migration console app

- Status: Accepted
- Date: 2026-12-11

## Context

pi writes each agent session as a JSONL transcript under the user's home
directory. OpenCode keeps its history in its local application data, currently a
SQLite database with a schema of its own. The tool reads pi's files and writes
into OpenCode's storage on the same machine. It runs as a console app for one
user, handles personal transcripts, and must not depend on either agent pinning
the tool to one internal format.

pi and OpenCode are both TypeScript projects, and OpenSpec, the repository's
process tool, already needs Node 22.20 or newer. A second runtime would add an
install step for every user of a tool whose whole job is local file conversion.

## Decision

The tool is a Node 22.20+ console application written in TypeScript, built with
`tsc`, and tested with the built-in `node:test` runner. npm is the package
manager and `package-lock.json` is committed.

Runtime dependencies stay at zero for the first release. The standard library
covers argument parsing, JSONL reading, path handling, and file access. OpenCode
storage sits behind a small adapter, so a later decision about how to write it
(its SQLite schema, its API, or an export format) does not leak into the rest of
the code.

Development dependencies are TypeScript, `@types/node`, ESLint,
typescript-eslint, and Prettier.

Alternatives:

- **Python with uv**: simpler file processing, but users need a second runtime.
- **Go**: one self-contained binary, but slower to write and it shares nothing
  with either agent's ecosystem.
- **Rust**: the same distribution benefit at a higher writing cost and with a
  smaller pool of contributors.

## Consequences

- Users need Node 22.20 or newer, which the repository's OpenSpec workflow
  already requires.
- The CLI runs from the repository with `npm start` and can be published to npm
  later without changing the stack.
- `node:sqlite` is still experimental in Node 22. If the migration path needs
  it, the storage adapter isolates the risk and a later change can swap in a
  stable driver without touching the conversion code.
- Windows and Linux are the supported platforms because pi runs on both.
