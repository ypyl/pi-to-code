# Migrate pi sessions into OpenCode (L2)

## Why

A pi user who moves to OpenCode loses their history. pi keeps every
conversation as a JSONL file under the home directory; OpenCode keeps its own
history in a local database. Nothing reads one and writes the other, so the
reason to switch has to compete with the cost of starting over.

## What Changes

- Add a `list` command that shows pi sessions with title, working directory,
  last update, and message count, and can narrow the list to one directory.
- Add a `migrate` command that imports selected sessions into OpenCode through
  the API recorded in `adr/0002-import-through-opencode-api.md`.
- Make migration a dry run unless the user asks to apply: the default prints
  what would be imported and why a session would be skipped.
- Preserve user and assistant text, model reasoning, and tool calls with their
  results, in the original order.
- Skip a session that is already in OpenCode, a session whose working directory
  no longer exists, and count unsupported content instead of dropping it
  silently.

This introduces one capability, `session-migration`, and no change to the
existing scaffold.

## Capabilities

**New Capabilities**:

- `session-migration`: listing pi sessions, choosing what to move, and importing
  a conversation into OpenCode.

**Modified Capabilities**: none.

## Impact

- New modules under `src/` for reading pi sessions, mapping them, talking to the
  OpenCode API, and the two commands.
- `src/cli.ts` gains argument parsing and dispatch.
- Tests gain JSONL fixtures and a fake OpenCode server.
- New decision: `adr/0002-import-through-opencode-api.md`.
- `README.md`, `CHANGELOG.md`, and `ARCHITECTURE.md` describe the tool and the
  new external system.
- Contract: OpenCode's experimental import schema, which the request body
  follows. The tool does not write OpenCode's database.

## Routing

0. **Observable behavior**: yes. A user can list pi sessions and move a
   conversation into OpenCode; both are new commands with new outcomes.
1. **Can it be undone easily?**: yes for the repository, and additive for the
   user. The code reverts in one commit. An imported OpenCode session can be
   deleted in the app; no pi file is modified.
2. **Can a machine prove it correct?**: yes. Unit tests cover parsing and
   mapping, and an integration test drives the CLI against a fake OpenCode
   server that validates the request body.
3. **Does anything outside the change depend on it?**: yes. The request body
   follows OpenCode's experimental import schema, and the tool reads pi's JSONL
   v3 format. Both are external contracts, so the change is L2.

Level: **L2**. It adds an external integration and carries an ADR gate before
the behavior gate.

## Assumptions

| Assumption | Trigger to revisit |
|---|---|
| OpenCode 2.5's import route and Basic auth stay as observed on 2026-12-11. | A release removes or reshapes `/api/experimental/session/import`, or changes the service file. |
| pi's JSONL v3 is stable enough to parse; unknown entry types are reported, not fatal. | pi changes the session format or bumps `version` above 3. |
| The server's state file is the reliable way to find the running service. | A platform stores the URL somewhere else; add discovery then. |
| One session per import request is small enough; the largest observed session is under 1 MB. | A session import fails on request size; add chunking or a different route. |
| Imported history is readable but not resumable with the original model when that provider is absent. | OpenCode refuses to open a session with an unknown model; map to a configured model then. |
| Unsupported content (images, shell executions, context edits, system prompts) is reported and not migrated. | A user needs images or shell history; add a mapping for them. |

## Out of scope

- Migrating settings, models, credentials, skills, prompts, or extensions.
- Editing or deleting pi sessions; the source is read-only.
- A viewer, a search UI, or a sync service.
- Migrating between machines.
- Undoing an import other than deleting the session in OpenCode.

## Approval

- Gate: L2 ADR
- Approved by: Yauhen Pyl
- Approved at: 2026-12-11
- Artifact: adr/0002-import-through-opencode-api.md sha256:ededcee0001b4e7d05690f502e59bbcd0e036faf7a4279dc461609dc84dca657
- Artifact: openspec/changes/migrate-sessions/proposal.md sha256:73c3684a2f7cd3c62ae1877c8cd93d4e5086d7113ee93fc73f8e393762f15aff
- Words: "(none)"

## Approval

- Gate: L2 delta spec
- Approved by: Yauhen Pyl
- Approved at: 2026-12-11
- Artifact: openspec/changes/migrate-sessions/specs/session-migration/spec.md sha256:b6ea7d2b1a2b52f089b44169935b5063c0756691700bc1714c00c5553065485b
- Artifact: openspec/changes/migrate-sessions/proposal.md sha256:73c3684a2f7cd3c62ae1877c8cd93d4e5086d7113ee93fc73f8e393762f15aff
- Words: "(none)"
