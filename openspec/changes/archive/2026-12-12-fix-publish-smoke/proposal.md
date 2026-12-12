# Run the publish smoke outside the repository (L0)

## Why

The Publish workflow smokes `npx pi-to-opencode@<version>` from the repository
root. The root `package.json` is also named `pi-to-opencode`, so npm exec
resolves the local package instead of the published one and fails with
`pi-to-opencode: not found`. In an empty directory the same command exits 0.
`0.1.3` published correctly; only the smoke step failed.

## What Changes

- Run the smoke from a fresh temporary directory, so npm resolves the published
  package.
- No package or workflow behavior otherwise.

## Capabilities

None. This restores the release smoke check; `skip_specs: true`.

## Impact

- `.github/workflows/publish.yml`: the smoke step changes directory.

## Routing

0. **Observable behavior**: none for users.
1. **Undo**: one commit.
2. **Machine proof**: the next release runs the smoke in a temp directory and
   reaches the GitHub release step.
3. **Outside contract**: none.

Level: **L0**.

## Out of scope

- Re-publishing `0.1.3`; it is live and correct.
- A new release just to get a green run.
