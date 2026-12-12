# 0004 Use npm trusted publishing over OIDC

- Status: Accepted
- Date: 2026-12-12

## Context

ADR 0003 publishes the package with a granular npm token stored in the
`NPM_TOKEN` repository secret. That token is long-lived, bypasses 2FA, and is a
standing credential with publish rights.

npm now restricts tokens that bypass 2FA: account changes from August 2026 and
direct publishing from January 2027. The package exists at `0.1.0`, so npm
trusted publishing is available for it. The publish workflow already requests
`id-token: write`, which is the permission trusted publishing needs.

npm trusted publishing requires npm CLI 11.5.1 or later. Node 22 ships npm 10,
so the publish job must use a newer npm, and the `.npmrc` that
`actions/setup-node` writes for `registry-url` assumes a token that will no
longer exist.

## Decision

Configure npm trusted publishing for the package and publish from the existing
workflow without a stored credential.

- On npmjs.com, the trusted publisher is the GitHub repository `ypyl/pi-to-code`
  and the workflow file `publish.yml`, with no environment.
- `.github/workflows/publish.yml` publishes on a tag, keeps the changelog and
  trunk-tip checks, requests `id-token: write`, and no longer sets
  `NODE_AUTH_TOKEN`.
- The publish job runs on Node 24, whose npm CLI supports OIDC. The CI matrix
  stays on Node 22.
- `registry-url` is removed from setup-node, so npm uses the public registry
  and the OIDC exchange instead of a token placeholder.
- Publishing is idempotent: if the tag's version already exists, the workflow
  skips the publish and continues to smoke and release.
- The smoke step waits for the version to resolve in the registry, not a fixed
  40 seconds.
- After a successful OIDC release, delete the `NPM_TOKEN` secret and revoke the
  token on npm.

This supersedes ADR 0003 only in how the workflow authenticates. The package
name, tag scheme, license, staged-first-release behavior, and rollback approach
in 0003 stand.

Alternatives:

- **Keep the token**: blocked by the January 2027 restriction and leaves a
  long-lived credential.
- **Use an environment-protected token**: still a stored secret; an environment
  adds approval but not removal of the credential.
- **Publish by hand**: loses provenance and makes the release a manual step.

## Consequences

- No long-lived npm credential exists after the switch.
- Only the configured workflow on this repository can publish. Renaming the
  workflow file requires updating the trusted publisher on npm.
- npm CLI must stay at 11.5.1 or newer in the publish job; Node 24 provides it.
- The npm account still needs 2FA for configuration and for approving a staged
  first release; CI publishing itself is authorized by OIDC.
- A token leak is no longer a standing risk; the remaining risk is a
  misconfigured trusted publisher or a compromised repository.
