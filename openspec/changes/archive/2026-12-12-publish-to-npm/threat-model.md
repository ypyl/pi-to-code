# Threat model: publish to npm

Scope: publishing a public CLI package from GitHub Actions. One maintainer, one
repository, one npm package.

## Assets

- The npm account and its publish credential.
- The package name `pi-to-opencode`, which users will trust and type.
- The contents of the published tarball, which run on users' machines.
- The repository's tags and trunk, which decide what ships.

## Entry points and trust boundaries

1. A maintainer pushes a tag to the public repository.
2. GitHub Actions runs the publish workflow with a repository secret.
3. The npm registry accepts or rejects the tarball.
4. `npx` downloads and executes the package on a user's machine.

## Threats

| # | Threat | Path | Likelihood | Impact | Mitigation |
|---|---|---|---|---|---|
| 1 | A leaked npm token lets someone publish as the maintainer | CI secret, logs | Low | High | Store the token only as a repository secret, never echo it, use a granular automation token, keep 2FA on the account, rotate on suspicion. |
| 2 | A malicious commit ships through a tag | tag, workflow | Low | High | The workflow requires the tagged commit to be the trunk tip, runs lint, build, and tests, and publishes with provenance. |
| 3 | A tarball carries files that should not ship | `files`, build output | Medium | Medium | Whitelist `dist/src`, test the packed file list, keep `.env` and logs out of the build. |
| 4 | A dependency or install script runs code on users' machines | package contents | Low | High | No runtime dependencies; `prepublishOnly` only builds; provenance ties the tarball to this repository. |
| 5 | A bad release cannot be removed | npm immutability | Medium | Medium | Smoke `npx` after publish, deprecate a bad version, fix forward. Unpublish is not the plan. |
| 6 | The package name is confused with another tool | registry | Low | Medium | Unscoped exact name, repository and homepage fields, README names the source. |
| 7 | The release workflow is changed to skip checks | repository | Low | High | The workflow is reviewed like code; branch protection on trunk and tag protection are repository settings the human owns. |

## Accepted risks

| Risk | Why accepted | Who accepted | Revisit when |
|---|---|---|---|
| npm is a third-party service that can be unavailable or compromised | Every public registry is; provenance and a lockfile limit the blast radius. | Yauhen Pyl | A second registry is needed. |
| A published version stays installable after a bad release | npm removes versions only briefly, and deleting history breaks lockfiles. | Yauhen Pyl | npm changes its unpublish policy. |
| The first publish uses a long-lived token | Trusted publishing needs a package that exists; the token is the bootstrap step. | Yauhen Pyl | The package exists; switch the workflow to OIDC. |
