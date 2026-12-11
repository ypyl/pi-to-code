# Tasks: bootstrap the pi-to-opencode console app

## 1. Record the stack

- [x] 1.1 Write `adr/0001-node-typescript-cli.md` with the chosen stack, the
  rejected options, and the consequences. Add its row to `adr/README.md`.
  Verify: `bash scripts/check-change.sh` reports the ADR link, and the index row
  points at the file.
- [x] 1.2 Set `x-level: L2` and `skip_specs: true` in the change metadata, and
  carry the level on the proposal's first line.
  Verify: `bash scripts/check-change.sh` accepts the change metadata.

## 2. Scaffold the app

- [x] 2.1 Add `package.json`, `package-lock.json`, and `tsconfig.json` for a
  Node 22.20+ ESM TypeScript package with no runtime dependencies.
  Verify: `npm ci` succeeds from a clean checkout.
- [x] 2.2 Add `src/cli.ts` with a `--help` path and exit codes, and
  `test/cli.test.ts` covering them.
  Verify: `npm test` builds and passes.
- [x] 2.3 Add `eslint.config.js` and `.prettierrc.json`.
  Verify: `npm run lint` passes.

## 3. Write the project documentation

- [x] 3.1 Replace `README.md` with the product README and fill **What this is**
  in `AGENTS.md`.
  Verify: the README has no template wording and the placeholder is gone.
- [x] 3.2 Fill every Project facts line: slug, stack, toolchain, trunk,
  template source, revision, date, lint, build, test, run, secrets,
  environments.
  Verify: `bash scripts/verify.sh` gets past the fact check and runs each
  declared command.
- [x] 3.3 Add the first `CONVENTIONS.md` entries, `.gitignore`, and
  `.editorconfig`.
  Verify: `bash scripts/check-change.sh` accepts the anchored ignore paths.
- [x] 3.4 Replace the template release notes in `CHANGELOG.md` with the
  project's first `## Unreleased` entry.
  Verify: the Unreleased heading is present and the entry names the scaffold.
- [x] 3.5 Write `threat-model.md` in the change folder.
  Verify: it names the assets, the entry points, and at least one mitigation per
  threat.

## 4. Wire CI

- [x] 4.1 Add `.github/workflows/ci.yml` that runs `npm ci`, lint, build, and
  tests on Ubuntu and Windows.
  Verify: `node scripts/check-change.sh` accepts the CI block and
  `gh workflow view ci.yml` finds the workflow.
- [x] 4.2 Push the change branch and let the workflow run.
  Verify: `gh run list` shows a green run for the branch commit. Record the run
  URL and its conclusion in the archive commit.
  Run: https://github.com/ypyl/pi-to-code/actions/runs/48885857439, success on
  ubuntu-latest and windows-latest.

## 5. Finish the change

- [x] 5.1 Run `review-change` and fix what it finds.
  Verify: its checklist has no open item.
- [x] 5.2 Run `bash scripts/verify.sh` and record the exact commands and
  results.
  Verify: exit 0.
- [ ] 5.3 Archive the change, merge it with `--no-ff`, and delete the branch.
  Verify: `openspec list` is empty and trunk carries the three commits.
