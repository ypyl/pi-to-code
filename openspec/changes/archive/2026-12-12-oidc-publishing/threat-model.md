# Threat model: npm trusted publishing

Scope: publishing `pi-to-opencode` from GitHub Actions with an OIDC identity
instead of a stored token. One maintainer, one npm package.

## Assets

- The npm package and its name, which users install with `npx`.
- The trusted publisher record on npm, which names the only workflow allowed to
  publish.
- The repository and its tags, which decide what that workflow builds.
- The provenance statement, which ties a tarball to a commit and a workflow.

## Entry points and trust boundaries

1. A maintainer pushes a tag to the public repository.
2. GitHub Actions issues a short-lived OIDC token scoped to the workflow.
3. npm verifies the token against the trusted publisher record and accepts the
   tarball.
4. `npx` downloads and runs the package on a user's machine.

There is no long-lived npm credential in the repository or in a secret.

## Threats

| # | Threat | Path | Likelihood | Impact | Mitigation |
|---|---|---|---|---|---|
| 1 | Another repository or workflow is trusted by mistake and publishes as this package | npm trusted publisher settings | Low | High | The publisher names `ypyl/pi-to-code` and `publish.yml` exactly, with no environment; review the setting after any workflow rename. |
| 2 | A compromised repository can tag and publish | tag, workflow | Low | High | Protect trunk and tags, review changes to the publish workflow, keep provenance, and require 2FA on the npm account. |
| 3 | A stolen OIDC token is replayed elsewhere | workflow | Low | High | The token is short-lived, audience-bound, and never written to disk or logs; it cannot be reused outside the run. |
| 4 | The workflow file is renamed and publishing silently stops | repository | Medium | Low | The trusted publisher names the file; a rename is paired with an npm setting change, and a failed publish is visible. |
| 5 | The publish job runs an npm too old for OIDC | Node image | Medium | Low | The job pins Node 24, whose npm is 11.5.1 or newer; a failure names the auth error. |
| 6 | The idempotent skip hides a bad existing version | rerun | Low | Medium | The skip only accepts an exact version that the tag already names; the smoke still runs against the live package, and a bad version is deprecated. |
| 7 | Users mistake the `0.0.0-stage` placeholder for a release | registry | Low | Low | The placeholder is documented; `latest` points at the real version. |

## Accepted risks

| Risk | Why accepted | Who accepted | Revisit when |
|---|---|---|---|
| npm is a third-party service that can be unavailable or compromised | Every public registry is; provenance and a lockfile limit the blast radius. | Yauhen Pyl | A second registry is needed. |
| A bad published version stays installable | npm versions are immutable; deleting history breaks lockfiles. | Yauhen Pyl | npm changes its unpublish policy. |
| The first release of a new package is staged for manual approval | This is npm's protection for new names; it only affects the first publish. | Yauhen Pyl | Staged publishing is required for every release. |
