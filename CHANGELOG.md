# Changelog

One entry per user-facing change, newest first, under `## Unreleased`. The rules
are in `AGENTS.md` under **Versions and changelog**.

## Unreleased

- **Migrate pi sessions into OpenCode.** `pi-to-opencode list` shows the pi
  sessions on this machine, filtered by project or as JSON. `pi-to-opencode
  migrate` imports selected sessions into a running OpenCode, keeping text,
  reasoning, tool calls and results, titles, times, and models. It is a dry run
  until `--apply`, skips sessions already imported, and reports content it
  cannot carry over.
- **A console app you can run.** `pi-to-opencode --help` prints usage and the
  command exits cleanly. Listing and migrating sessions is not available yet.
