# Repo facts

Operational facts confirmed in this repository. Not instructions. A fact names
its evidence, and it is removed when the repository contradicts it.

Rules:

- A fact is recorded with the evidence that produced it: what was tried, what
  happened, and the date. One run is enough here. Two confirmations are needed
  before a fact becomes a rule, or moves to Project facts.
- A fact never overrides `AGENTS.md`, a spec, or a gate. If it would, it is a
  decision, not a fact.
- A stable command moves to `AGENTS.md` Project facts and leaves this file.
- Keep this file under about 80 lines. Prune before adding.

## Commands

- 2026-12-11: `npm ci`, `npm run lint`, `npm run build`, and `npm test` pass on
  Windows with Node 22.23.5 and npm 10.9.9. `npm test` builds and runs 4 tests.
- 2026-12-11: run the shell scripts through Git Bash:
  `"C:\Program Files\Git\bin\bash.exe" scripts/verify.sh`. PowerShell resolves
  `bash` to WSL, which cannot see Node, so `check-change.sh` skips the approval
  hash check and reports the OpenSpec version as unknown.

## Environment

- 2026-12-11: Windows 11, Node 22.23.5, npm 10.9.9, OpenSpec 2.3.0, Git for
  Windows, GitHub CLI 2.106.1 authenticated as `ypyl`.
- 2026-12-11: pi stores sessions as JSONL v3 under
  `~/.pi/agent/sessions/<encoded-cwd>/<timestamp>_<uuid>.jsonl`, one entry per
  line: `session`, `model_change`, `thinking_level_change`, `message`.
- 2026-12-11: OpenCode 2.5.x keeps sessions in
  `~/.local/share/opencode/opencode.db`, a SQLite database with `session_v2`,
  `session_message`, and `session_part` tables; the older `session`, `message`,
  and `part` tables are still present. Read-only inspection with `node:sqlite`.
- 2026-12-11: `POST /api/experimental/session/import` works on OpenCode 2.5.1
  with HTTP Basic auth `opencode:<password>` from
  `~/.local/state/opencode/service.json`. An imported session lands in the
  project for its git worktree, and tool results attach to their calls.
- 2026-12-11: pi assistant thinking parts carry their text in `thinking`, not
  `text` (369 of 369 sampled). The mapper accepts both fields.
- 2026-12-12: image attachments import as `files` (base64 + `source: inline`)
  and tool images as tool content `{ type: "file", uri: "data:..." }`. A shell
  message needs a `msg_` message id and a separate `sh_` shell id. An assistant
  message without `time.completed` is dropped by the server.
- 2026-12-12: OpenCode keeps a session and its messages after its working
  directory is deleted. A probe imported a session, deleted the folder, and
  `session.get`, the message list, and the directory listing still answered.
  The folder matters only for file and tool work on resume.
- 2026-12-12: the npm name `pi-to-opencode` is live; `latest` is `0.1.3`.
  Releases publish with npm trusted publishing over OIDC, and the `NPM_TOKEN`
  secret is removed. `0.1.0` and `0.1.2` shipped `dist/src/cli.js` as 644 and
  fail to run from `npx` on Linux; `0.1.3` ships 755.
- 2026-12-12: `npx pi-to-opencode@<version>` run inside a directory whose
  `package.json` has the same name resolves the local package and fails with
  `pi-to-opencode: not found`. Run the smoke from a fresh temporary directory.

## Generated files

- `dist/` is compiled by `npm run build` and ignored by git.
- `.tmp/check-change-*` is scratch written by `scripts/check-change.sh`.
- `.tmp/gate/` holds gate pages and submissions until the change archives.
