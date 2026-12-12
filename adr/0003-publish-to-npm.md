# 0003 Publish the CLI to npm from a release tag

- Status: Superseded by 0004
- Date: 2026-12-12

## Context

The tool runs from a clone: `npm ci`, `npm run build`, `npm start`. That is fine
for its author and poor for a pi user who wants to move sessions once. Node
22.20 is already a requirement, so npm is the natural distribution channel, and
`npx pi-to-opencode` needs no global install.

The package name `pi-to-opencode` is free on the public registry. The repository
is public, so npm provenance can tie a published tarball to the commit and the
workflow that built it.

npm requires a version in `package.json`. This repository treats a git tag as the
version and carries no release number in files. Publishing can keep that rule:
the tag is the source of truth, and the workflow writes the tag's version into
`package.json` only for the publish job.

The repository has no license. A public package without one is not usable by
most people.

## Decision

Publish the unscoped package `pi-to-opencode` to the public npm registry from a
GitHub Actions workflow that runs on a tag named
`pi-to-opencode-v<semver>`.

- The tag is the release. The workflow rejects a tag whose version has no
  matching `## pi-to-opencode-v<version>` changelog heading.
- The workflow checks that the tagged commit is the trunk tip, runs lint, build,
  and tests, writes the tag's version into `package.json`, publishes with
  provenance, smokes `npx pi-to-opencode@<version> --help`, and creates a GitHub
  release.
- Authentication is a granular npm automation token in the `NPM_TOKEN`
  repository secret, with 2FA on the account. Trusted publishing over OIDC is
  the upgrade path once the package exists; the workflow already requests the
  OIDC permission.
- The package is MIT licensed. The published tarball contains the built CLI and
  its runtime modules only.
- Rollback is `npm deprecate` with a message pointing at the previous version.
  npm versions are immutable; nothing is unpublished.

Alternatives:

- **GitHub Packages**: requires a token to install, so `npx` does not work for
  anonymous users.
- **Manual `npm publish`**: no provenance, and the release depends on a local
  machine state.
- **JSR**: a Deno-first registry; most pi users have Node and npm.
- **A standalone binary**: more distribution work per platform for a tool that
  already requires Node.

## Consequences

- The repository keeps `version: 0.0.0`. Only the publish job writes a real
  version, derived from the tag.
- A release needs a green CI run and a changelog heading before the tag.
- The npm token is a credential with publish rights. It lives only in the
  repository secret, is never printed, and should be granular and rotated.
- The first publish needs the human to create the npm token and add the secret.
- A bad release cannot be deleted after 72 hours; it is deprecated instead.
- Provenance makes the published tarball traceable to the commit and workflow.
