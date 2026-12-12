# Changelog

One entry per user-facing change, newest first, under `## Unreleased`. The rules
are in `AGENTS.md` under **Versions and changelog**.

## Unreleased

## pi-to-opencode-v0.1.3

- **A working npx install on Linux.** The published bin is executable, so
  `npx pi-to-opencode` runs on Linux as well as Windows.

## pi-to-opencode-v0.1.2

- **Trusted publishing.** Releases are published by GitHub Actions with npm
  trusted publishing, so no npm token is stored. Nothing changes for users.
  This is the first release through OIDC; `0.1.1` was never published.

## pi-to-opencode-v0.1.0

- **Install with npx.** The CLI is published as `pi-to-opencode` on npm, so
  `npx pi-to-opencode list` works without cloning the repository. Releases are
  cut from a `pi-to-opencode-v<semver>` tag by a workflow that checks the
  changelog, runs the tests, publishes with provenance, and smokes the package.
- **Archive sessions whose folder is gone.** `migrate --directory <path>`
  imports sessions whose working directory no longer exists, or that OpenCode
  cannot resolve, into that directory instead of skipping them. The original
  path is kept with the session.
- **Migrate the rest of a session.** Images you attached and images a tool
  returned now arrive with the conversation. Shell commands you ran directly
  appear as shell steps. Context edits that removed a message are applied, so
  removed content stays removed. Custom and unknown entries are kept as session
  notices. Add `--include-system-prompts` to keep pi's system prompt as a
  notice; it is off by default because of its size.
- **Migrate pi sessions into OpenCode.** `pi-to-opencode list` shows the pi
  sessions on this machine, filtered by project or as JSON. `pi-to-opencode
  migrate` imports selected sessions into a running OpenCode, keeping text,
  reasoning, tool calls and results, titles, times, and models. It is a dry run
  until `--apply`, skips sessions already imported, and reports content it
  cannot carry over.
- **A console app you can run.** `pi-to-opencode --help` prints usage and the
  command exits cleanly. Listing and migrating sessions is not available yet.
