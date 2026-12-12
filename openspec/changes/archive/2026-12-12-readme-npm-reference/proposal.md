# Point the README at the npm package (L0)

## Why

The README says the package is on npm but does not link to it. A reader has to
build the URL; a badge and a link make the published package obvious.

## What Changes

- Add an npm version badge under the title.
- Link `pi-to-opencode` to its npm page in the install section.
- Show the global install command and the current pinned version.

## Capabilities

None. Documentation only; `skip_specs: true`. The distribution requirement that
the package installs with `npx` is unchanged.

## Impact

- `README.md` only.

## Routing

0. **Observable behavior**: none.
1. **Undo**: one commit.
2. **Machine proof**: the README commands are the existing published ones; a
   link check is not needed.
3. **Outside contract**: none.

Level: **L0**.

## Out of scope

- Any change to the package or workflow.
