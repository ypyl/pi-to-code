# Bootstrap the pi-to-opencode console app (L2)

## Why

This repository is a fresh copy of the AI-first template. It carries the process
and none of the product: no stack, no scaffold, no commands, and no CI. The
product is a console tool that moves pi agent session history into OpenCode, and
every later change needs a runnable repository before it can add behavior.

## What Changes

- Record the stack decision in `adr/0001-node-typescript-cli.md`: Node 22.20+,
  TypeScript, npm, no runtime dependencies, `node:test`, ESLint, Prettier.
- Replace the template README with the product README, and fill **What this is**
  in `AGENTS.md`.
- Fill Project facts: product slug, stack, toolchain, trunk, template source and
  revision, lint, build, test, run, secrets, environments.
- Scaffold the console app: `package.json`, `package-lock.json`, `tsconfig.json`,
  ESLint and Prettier config, a `--help` entry point, and tests for its exit
  codes.
- Add `CONVENTIONS.md` entries for formatting, error handling, tests,
  dependencies, and the ignore policy.
- Add `.gitignore`, `.editorconfig`, and the GitHub Actions CI workflow that runs
  lint, build, and tests on Ubuntu and Windows.
- Add the first `CHANGELOG.md` entry and remove the template's own release notes.
- Add `threat-model.md` for the personal session data the tool will handle.

No product behavior changes. The scaffold prints usage and nothing else.
`skip_specs: true` records that: the migration capability arrives in the first
feature change, with its own delta spec.

## Capabilities

**New Capabilities**: none. This change adds no product behavior.

**Modified Capabilities**: none.

## Impact

- `AGENTS.md`: **What this is**, Project facts, CI block.
- `adr/0001-node-typescript-cli.md` and the ADR index.
- `README.md`, `CONVENTIONS.md`, `CHANGELOG.md`.
- New: `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.js`,
  `.prettierrc.json`, `.gitignore`, `.editorconfig`, `src/`, `test/`,
  `.github/workflows/ci.yml`.
- Decision: the stack and its development dependencies. No published contract
  moves. OpenCode's storage format is an external contract the first migration
  change must respect; this change only names it.

## Routing

0. **Observable behavior**: none. The scaffold prints usage, which is plumbing,
   not a capability. The migration requirements arrive with the first feature
   change.
1. **Can it be undone easily?**: yes. One commit reverts the scaffold; no data
   is touched and nothing is published.
2. **Can a machine prove it correct?**: yes. `npm run lint`, `npm run build`,
   `npm test`, and `bash scripts/verify.sh` fail on a broken scaffold.
3. **Does anything outside depend on it?**: no. No schema, API, or permission
   model is published.

Level: **L2**. The routing table puts a stack choice and new dependencies at L2,
and bootstrap is defined as one L2 change.

## Answers

| # | Topic | Answer |
|---|---|---|
| 1 | What it does | "allows ot migrate pi code agent sessions to opencode" |
| 2 | Who it is for | "for users of pi who wants to migrate to opencode and keep sessions in one place" |
| 3 | What it is not | "notthing to add here, it is easy to say what it is - just migration tool" |
| 4 | Data | "personal data - pi code agent sessions. It is local tool" |
| 5 | Load | "one user" |
| 6 | Platform | "consoel app" |
| 7 | Stack | "no preferences" |
| 8 | Where it runs | "local tool" |
| 9 | CI | "yes, github, there is a already a project from where it was cloned https://github.com/ypyl/pi-to-code" |
| 10 | Secrets | "no secrets" |

## Assumptions

| Assumption | Trigger to revisit |
|---|---|
| Stack is Node 22.20+ with TypeScript and npm, because pi and OpenCode are TypeScript and Node is already required. | A migration path that needs a runtime npm cannot provide, or a user without Node. |
| The first release has no runtime dependencies and is distributed from the repository (`npm start`), not npm. | Someone asks to install the tool without cloning it. |
| Tests use the built-in `node:test` runner, so CI has no test framework to install. | The tests need fixtures or mocking the runner cannot express. |
| CI runs on Ubuntu and Windows, because pi runs on both and path handling differs. | The Windows run costs more time than the path coverage is worth. |
| Trunk is `master`, the branch the repository was cloned on. | The remote changes its default branch. |
| The tool reads pi's JSONL sessions from the pi home directory and writes OpenCode's local storage on the same machine. | The first feature change finds pi or OpenCode using a different store. |
| The migration writes only after a dry run and a backup of the target store. | OpenCode offers an import path that makes direct writes unnecessary. |

## Out of scope

- Listing, converting, or writing sessions. That is the first feature change.
- Migrating settings, skills, prompts, credentials, or anything other than
  sessions.
- A viewer, a sync service, or a GUI.
- Publishing to npm and a deploy pipeline. There is no hosted environment.
- Cross-machine migration. The tool works on one machine at a time.

## Approval

- Gate: L2 ADR
- Approved by: Yauhen Pyl
- Approved at: 2026-12-11
- Artifact: adr/0001-node-typescript-cli.md sha256:1b96e506eb2b5011b141b20a0251c03adb42cbb89f1d6b253c15a5b411395e25
- Artifact: openspec/changes/bootstrap/proposal.md sha256:cebcf7853391f6d025db4bc419c208e76b96fccd31b95198ac6acda28af38421
- Words: "(none)"
