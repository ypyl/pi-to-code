# Design: migrate pi sessions into OpenCode

## Context

The decision is `adr/0002-import-through-opencode-api.md`: read pi's JSONL and
submit a projected transcript to OpenCode's HTTP import route. This file covers
the command surface, the mapping, service discovery, and the tests.

## Command surface

```
pi-to-opencode list [--cwd <path>] [--json] [--pi-home <path>]
pi-to-opencode migrate (<id|file>... | --all | --cwd <path>)
                      [--apply] [--pi-home <path>] [--server <url>]
```

`list` works offline. `migrate` connects to OpenCode first, because the plan must
know which sessions are already there. Without `--apply` it stops after printing
the plan. A bare `migrate` with no selection is a usage error.

The pi home defaults to `~/.pi/agent/sessions` and `--pi-home` overrides it.

## Reading pi

A session is one JSONL file. The first line is a `session` entry with `version:
3`, an id, a timestamp, and the working directory. Later lines are entries:
`model_change`, `thinking_level_change`, `session_info`, `custom`,
`context_edit`, or `message`.

Each message has a role: `user`, `assistant`, `system`, `toolResult`, or
`bashExecution`. User and assistant messages carry an ordered `content` array
whose parts are `text`, `thinking`, `toolCall`, or `image`. A `toolResult`
message names the `toolCallId` it answers.

Unknown entry types and unknown part types are counted, never fatal.

## Mapping

| pi | OpenCode |
|---|---|
| `session.timestamp`, `session.id`, `session.cwd` | session `time.created`, `metadata.pi`, `location` |
| latest `model_change`, or the assistant message's own `provider` and `model` | `info.model`, assistant `model` |
| `session_info.name`, else first user text, else `pi session <date>` | session title |
| user `text` parts | one user message, parts joined in order |
| assistant `text` | assistant `content` entry `text` |
| assistant `thinking` | assistant `content` entry `reasoning` |
| assistant `toolCall` plus the matching `toolResult` | assistant `content` entry `tool` in state `completed` (or `error`) |
| `toolResult.content` text | the tool entry's `state.content` |
| assistant `usage` | message tokens and cost, summed into `info` |
| images, `system`, `bashExecution`, `custom`, `context_edit` | not migrated; counted per session |
| one final state | an `idle` message with outcome `succeeded` |

A tool call with no result becomes a `completed` tool entry with an empty text
content, because the schema requires at least one content item. Its count is
added to the unsupported report.

Session ids, message ids, and part ids are generated fresh. The pi id lives only
in `metadata.pi.sessionID`, which is also the duplicate key.

## Service discovery

1. `--server <url>` when given.
2. `~/.local/state/opencode/service.json`: `url` and `password`.
3. `~/.config/opencode/service.json`: `password` only, plus the URL from
   `opencode api get /api/info` when that CLI is on `PATH`.
4. Otherwise stop with a message that says to start OpenCode or pass `--server`.

Requests use HTTP Basic auth with username `opencode` and that password. The
password is read from the file, sent only to localhost, and never printed.

Before importing, the client calls `GET /api/info` and records the version. It
resolves the project for the session's directory with `GET /api/location`. For
duplicates it pages `GET /api/session?directory=<dir>` and compares
`metadata.pi.sessionID`.

## Import

One `POST /api/experimental/session/import` per session, with the info object,
the message array, and the location. A failed session is reported with the
server's message and the batch continues; the command exits non-zero if any
session failed. Import is atomic per session, so a failure leaves no partial
session.

## Reporting

Readable output has one line per session: imported, would import, or skipped,
with the title and the reason. Counts of unsupported content follow the line.
JSON output is not offered for `migrate` in this change; the readable report is
the contract.

Message text never appears in progress output or errors. Titles do, because they
are how a person recognizes a session.

## Tests

- Fixture JSONL files under `test/fixtures/` with synthetic sessions only.
- Parser and mapping tests against those fixtures.
- A fake OpenCode server built on `node:http` that implements `/api/info`,
  `/api/location`, `GET /api/session`, and the import route, and records every
  import body. The CLI integration test spawns the built CLI against it, using a
  temporary pi home.

## Limits

- Sessions are read whole. The largest observed is under 1 MB; a marker records
  the upgrade trigger.
- Images, shell executions, context edits, and system prompts are not migrated.
- Parent and child sessions are imported as independent sessions; the parent
  link is not reproduced.
