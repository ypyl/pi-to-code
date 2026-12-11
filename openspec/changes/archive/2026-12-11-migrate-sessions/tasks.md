# Tasks: migrate pi sessions into OpenCode

## 1. Read pi sessions

- [x] 1.1 Parse a pi session file into metadata plus ordered entries, accepting
  JSONL v3 and tolerating unknown entry and part types.
  Verify: a parser test over a synthetic fixture yields the expected entries.
- [x] 1.2 Discover session files under the pi home, with an optional working
  directory filter, ordered newest first.
  Verify: a test shows two directories and the newest-first order.

## 2. Map a session to OpenCode's import format

- [x] 2.1 Map session identity, title, model, timestamps, and token and cost
  totals.
  Verify: a mapping test asserts title, model, and times.
- [x] 2.2 Map user and assistant turns, reasoning, and ordered tool calls with
  their results.
  Verify: a mapping test asserts order and tool pairing.
- [x] 2.3 Count unsupported content per session.
  Verify: a test with an unsupported part reports the count.

## 3. Talk to OpenCode

- [x] 3.1 Discover the service and authenticate.
  Verify: tests cover the service file, the `--server` override, and the
  missing-service error.
- [x] 3.2 Preflight with `/api/info`, resolve the project with `/api/location`,
  and page the session list for duplicate detection.
  Verify: the fake server test asserts one preflight and the duplicate skip.
- [x] 3.3 Import one session and report the server's rejection without a guessed
  fallback.
  Verify: the fake server test asserts the request body and the error path.

## 4. Add the commands

- [x] 4.1 Dispatch `list` and `migrate`, with usage errors and exit codes.
  Verify: CLI tests cover the usage error and both exit paths.
- [x] 4.2 Make `migrate` a dry run unless `--apply` is passed, and report each
  selected session with its reason.
  Verify: the fake server test asserts zero imports without `--apply`, and the
  expected imports with it.
- [x] 4.3 Keep the pi file read-only and never print message bodies.
  Verify: the integration test compares the file bytes before and after.

## 5. Document the change

- [x] 5.1 Update `README.md` with the two commands and the OpenCode requirement.
  Verify: the commands in the README run as written.
- [x] 5.2 Update `ARCHITECTURE.md` with the new external system.
  Verify: the context and container views name the OpenCode service and the pi
  files.
- [x] 5.3 Add a `CHANGELOG.md` entry under `## Unreleased`.
  Verify: the entry names what a user can now do.

## 6. Finish the change

- [x] 6.1 Run `review-change` and fix every Must fix.
  Verify: no open item in its report.
- [x] 6.2 Run `bash scripts/verify.sh` and record the commands and results.
  Verify: exit 0.
- [ ] 6.3 Push the branch, let CI pass, archive, merge, and delete the branch.
  Verify: a green run for the merged tip and empty `openspec list`.
