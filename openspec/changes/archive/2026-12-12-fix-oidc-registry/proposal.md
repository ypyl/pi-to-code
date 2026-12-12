# Point npm at the registry for OIDC (L0)

## Why

The 0.1.1 publish run failed with `ENEEDAUTH`. With `registry-url` removed, the
runner has no `.npmrc` at all, so npm does not enter the OIDC exchange. npm needs
a registry line but must not see a token line, which is the opposite failure the
`registry-url` option causes.

## What Changes

- Write a user `.npmrc` with only `registry=https://registry.npmjs.org/` before
  the publish job installs or publishes.
- No token line, no secret, no code.

## Capabilities

None. Release behavior is unchanged; the distribution requirement that a tag
publishes and installs with `npx` stays intact. `skip_specs: true`.

## Impact

- `.github/workflows/publish.yml`: one step.
- The 0.1.1 tag is re-cut after the fix, since it never published.

## Routing

0. **Observable behavior**: none.
1. **Undo**: one commit.
2. **Machine proof**: the 0.1.1 publish run reaches npm instead of `ENEEDAUTH`.
3. **Outside contract**: no change; the trusted publisher and package are
   already configured.

Level: **L0**.

## Out of scope

- Changing the trusted publisher configuration.
- Reverting to a token.
