# Archive sessions whose folder is gone (L1)

## Why

525 pi sessions point at working directories that no longer exist, and one more
points at a POSIX path OpenCode cannot resolve on Windows. Their history is
still in pi, and OpenCode keeps a session even when its folder disappears, but
the migration currently refuses to import them. The user asked to migrate
everything possible.

## What Changes

- Add `--directory <path>` to `migrate`. When a session's working directory is
  gone, or OpenCode cannot resolve it, the session is imported into that
  directory instead of being skipped.
- Record the original working directory in the session metadata.
- Say in the report when a session was archived into the fallback directory.
- Keep the current skip when no archive directory is given.

## Capabilities

**New Capabilities**: none.

**Modified Capabilities**:

- `session-migration`: a session whose directory is gone can be archived into a
  directory the user names, instead of being skipped.

## Impact

- `src/cli.ts`: the new flag.
- `src/commands/migrate.ts`: effective-directory resolution, fallback on an
  unresolvable location, and the report line.
- `src/pi/map.ts`: the original path in metadata.
- Tests and fixtures gain a missing-directory session, a fake location failure,
  and the flag.
- `README.md` and `CHANGELOG.md` describe the option.
- No new dependency and no new external contract.

## Routing

0. **Observable behavior**: yes. Sessions that were skipped can now be
   imported into a chosen directory.
1. **Can it be undone easily?**: yes. One commit reverts the option; imported
   sessions are additive and can be deleted in OpenCode.
2. **Can a machine prove it correct?**: yes. CLI tests cover the fallback, the
   unresolvable location, and the missing-directory error.
3. **Does anything outside the change depend on it?**: no new contract. The
   import route and schema are unchanged.

Level: **L1**.

## Assumptions

| Assumption | Trigger to revisit |
|---|---|
| OpenCode keeps a session after its folder is deleted. | A release deletes sessions with missing folders; revisit the archive strategy. |
| A missing location is reported as a 404. | Another status appears for a bad directory; extend the fallback condition. |
| One archive directory is enough for every orphan. | A user needs per-project grouping; add a mapping file then. |

## Out of scope

- Recreating the original directories.
- Per-session destination choice.
- Merging an archived session back into a recreated project.

## Approval

- Gate: L1 delta spec
- Approved by: Yauhen Pyl
- Approved at: 2026-12-12
- Artifact: openspec/changes/archive-orphan-sessions/specs/session-migration/spec.md sha256:b20b5c2190c82dc3e7ea1ad6dcd2b16f626b1c8961006841d2a717b73606ff33
- Artifact: openspec/changes/archive-orphan-sessions/proposal.md sha256:0529770cb7ee6058fe4dc78fe9f9ab4746efcf1de7e803b01dae987e6301a59a
- Words: "(none)"
