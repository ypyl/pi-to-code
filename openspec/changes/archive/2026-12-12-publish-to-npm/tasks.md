# Tasks: publish the CLI to npm

## 1. Package metadata

- [ ] 1.1 Remove `private`, add license, repository, homepage, bugs, keywords,
  `files`, and `prepublishOnly`.
  Verify: `npm pack --json` lists `dist/src/cli.js`, `LICENSE`, and no tests.
- [ ] 1.2 Add `LICENSE` with MIT and the copyright line.
  Verify: the file is in the tarball and named in `package.json`.

## 2. Release check

- [ ] 2.1 Add `scripts/check-release.mjs` that validates the tag, the changelog
  heading, and the package name.
  Verify: `node scripts/check-release.mjs pi-to-opencode-v0.1.0` prints `0.1.0`
  after the changelog has the heading.
- [ ] 2.2 Add tests for a passing tag, a missing heading, and a malformed tag.
  Verify: `npm test` passes the new cases.

## 3. Publish workflow

- [ ] 3.1 Add `.github/workflows/publish.yml` for a tag push, with the trunk
  check, checks, version injection, provenance, smoke, and GitHub release.
  Verify: the workflow file parses and the steps match the design.
- [ ] 3.2 Fill the Deploy block in `AGENTS.md`.
  Verify: `node scripts/check-change.sh` accepts the complete block.

## 4. Packaging test

- [ ] 4.1 Add `test/package.test.ts` that packs, inspects the file list,
  installs the tarball, and runs the CLI.
  Verify: the test passes locally and in CI.

## 5. Documents

- [ ] 5.1 Add install and release instructions to `README.md` and an entry to
  `CHANGELOG.md`.
  Verify: the README commands run.
- [ ] 5.2 Add the npm registry to `ARCHITECTURE.md`.
  Verify: the context and container views name it.
- [ ] 5.3 Update the version fact in `AGENTS.md`.
  Verify: the fact says the tag is the version and the repository stays at
  `0.0.0`.

## 6. Finish

- [ ] 6.1 Run `review-change`, then `bash scripts/verify.sh`.
  Verify: no open item and exit 0.
- [ ] 6.2 Push, let CI pass, archive, merge, and delete the branch.
  Verify: green run for the merged tip and empty `openspec list`.
- [ ] 6.3 Tell the human the one manual step: create the npm token and add
  `NPM_TOKEN`, then push the first tag.
  Verify: the instructions name the exact secret and tag.
