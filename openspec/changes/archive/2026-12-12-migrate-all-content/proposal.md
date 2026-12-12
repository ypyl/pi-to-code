# Migrate the rest of a pi session (L1)

## Why

The first migration keeps text, reasoning, and tool calls, and reports the rest
as not migrated: 2,417 images, 928 system prompts, 272 context edits, 148 shell
executions, 92 custom entries, and 89 unknown entries in the current library.
Most of that can be carried over, and a user who migrates should not have to
leave screenshots and shell history behind.

## What Changes

- Migrate images the user attached and images a tool returned, with their media
  type.
- Migrate commands run directly in pi as shell steps, with command, exit code,
  and output.
- Apply a pi context edit that removes a message, so removed content is not
  resurrected.
- Preserve custom entries and unrecognized entry types as session notices.
- Preserve pi system prompts as notices when the user asks for them. They are
  large, and OpenCode already supplies its own prompt, so they stay opt-in.
- Report only what still cannot be represented: unrecognized message parts and
  context edits the tool cannot apply.

## Capabilities

**New Capabilities**: none.

**Modified Capabilities**:

- `session-migration`: images, shell executions, context edits, and session
  events join the migration; the report shrinks to what remains impossible.

## Impact

- `src/pi/map.ts`: mapping for images, shell messages, system notices, custom
  and unknown entries, and context edits.
- `src/opencode/types.ts`: shell and system message shapes, file attachments.
- `src/commands/migrate.ts` and `src/cli.ts`: the `--include-system-prompts`
  flag and the extras line.
- Tests and fixtures gain images, a shell command, a context edit, and a custom
  entry.
- `README.md` and `CHANGELOG.md` describe the wider migration.
- No new dependency and no new external contract; the same import route and
  schema carry the new content.

## Routing

0. **Observable behavior**: yes. Images, shell steps, and notices now appear in
   imported sessions; removed messages stay removed.
1. **Can it be undone easily?**: yes. One commit reverts the mapping. Imports
   stay additive and can be deleted in OpenCode.
2. **Can a machine prove it correct?**: yes. Mapping and CLI tests cover each
   new content type, and the real API was probed for images, shell, system
   notices, and context edits.
3. **Does anything outside the change depend on it?**: no new contract. The
   change uses message types and attachment fields already in the import schema
   recorded by ADR 0002.

Level: **L1**. Observable behavior changes, no contract, dependency, or stack
decision moves.

## Assumptions

| Assumption | Trigger to revisit |
|---|---|
| A system message is shown in the session but not sent to the model. | A prompt context check shows a migrated system prompt in the model input. |
| A data URL is accepted as tool file content up to the schema's attachment limit. | A tool image import is rejected; move large images to a blob or skip them with a reason. |
| Every pi context edit either removes a message or is not representable. | A replacement edit appears in the library; define its mapping. |
| Custom and unknown entries are small enough to store as notices. | A notice exceeds a few kilobytes; store it as metadata or skip it. |

## Out of scope

- Editing pi files or reversing an import.
- Mapping pi extensions to OpenCode extensions.
- System prompts in the model context. They are preserved as notices only.
- A viewer or a search UI.

## Approval

- Gate: L1 delta spec
- Approved by: Yauhen Pyl
- Approved at: 2026-12-12
- Artifact: openspec/changes/migrate-all-content/specs/session-migration/spec.md sha256:944e8b9ed80326f1f3c9d2d68cd95e9b29bb3c6796d4e1ca8b63f15c09be6a6c
- Artifact: openspec/changes/migrate-all-content/proposal.md sha256:9666c324ff8cb1ce2fdfa35e8e4a72e56da9893175bc456da946c54ecfce9829
- Words: "(none)"
