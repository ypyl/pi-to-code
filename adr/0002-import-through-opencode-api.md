# 0002 Import sessions through the OpenCode HTTP API

- Status: Accepted
- Date: 2026-12-11

## Context

pi writes each session as an append-only JSONL file under the user's home
directory. OpenCode 2.5 keeps its history in `opencode.db`, a SQLite database
whose schema belongs to OpenCode and changes with its releases. The running
OpenCode service owns that database, its write-ahead log, and its migrations.

The same service exposes an HTTP API on localhost. Two routes matter:

- `POST /api/experimental/session/import` accepts a projected transcript: a
  `Session.Info` object and an ordered array of `Session.Message.Info`.
- `GET /api/experimental/session/{id}/export` returns a session in the same
  projected shape, which documents the import format.

`GET /api/info` reports the server version, its URL, and readiness. Every route
except `/api/info` requires HTTP Basic auth with the password in
`~/.local/state/opencode/service.json`; that file also carries the current URL.

Writing the database directly would mean reproducing `session_v2`,
`session_message`, `session_part`, project ids, sequence numbers, and part
ordering, and keeping all of it correct across migrations. A mistake corrupts
existing history.

## Decision

The tool reads pi's JSONL v3 files and imports each session through
`POST /api/experimental/session/import`, in one request per session. It never
writes `opencode.db`.

The service is discovered from the state service file. When that file is
missing, the tool asks the `opencode` CLI for `/api/info`. If neither works, it
stops before writing and says how to start OpenCode.

Duplicate detection uses the source session id that the import stores in the
session's `metadata`. A session whose id is already present is skipped.

The import schema is treated as an external contract. The tool checks the
server version before importing, and a rejected import stops that session with
the server's message rather than a guessed fallback.

Alternatives:

- **Write SQLite directly**: no dependency on an experimental endpoint, but it
  duplicates an internal schema, races the running service, and can corrupt
  history.
- **An OpenCode import command**: no such CLI command exists; the API is the
  supported surface.
- **An OpenCode plugin**: still uses the same API, adds install steps and a
  second codebase inside the user's config.
- **Write the legacy JSON storage**: the current release no longer reads it.

## Consequences

- A breaking change to the experimental import route stops migration with a
  clear error. That is safer than a silent schema mismatch.
- Import is atomic per session, not per batch. A batch can import some sessions
  and fail others; the report names every outcome.
- The tool depends on OpenCode running. It is a migration into a live app, and
  that is acceptable for a local tool.
- The auth password is read from a local file and sent only to localhost. It is
  never printed or placed on a command line.
- No runtime dependency is added; `fetch` and the standard library cover the
  read, the mapping, and the request.
- Imported sessions belong to the OpenCode project for their git worktree,
  because the service resolves the project from the directory.
