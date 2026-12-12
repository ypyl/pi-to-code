# Make the published bin executable (L0)

## Why

`npx pi-to-opencode@0.1.0` and `0.1.2` fail on Linux with `pi-to-opencode: not
found`. The tarball stores `dist/src/cli.js` as `644`; npm links the bin to that
file, and a non-executable target cannot be executed on Unix. The existing
distribution requirement "Install without a clone" is broken on Linux, not
missing.

## What Changes

- Chmod `dist/src/cli.js` to `755` after every build.
- Run the installed bin in the package test on Unix, so a regression fails CI
  before a release.
- Publish `0.1.3` and deprecate `0.1.0` and `0.1.2`, which carry the broken
  tarball.

## Capabilities

None. This restores the distribution requirement that a published package runs
with `npx`; `skip_specs: true`.

## Impact

- `scripts/make-bin-executable.mjs`, `package.json` (`postbuild`).
- `test/package.test.ts`.
- `CHANGELOG.md` for `0.1.3`.
- No dependency and no external contract change.

## Routing

0. **Observable behavior**: fixes an install that was promised and broken. It
   moves no requirement.
1. **Undo**: one commit.
2. **Machine proof**: the package test runs the installed bin on Linux; CI
   proves it.
3. **Outside contract**: none.

Level: **L0**.

## Out of scope

- Changing the package name or bin name.
- Unpublishing the broken versions; they are deprecated instead.
