# Publish the CLI to npm (L2)

## Why

The tool only runs from a clone. A pi user who wants to migrate once should not
have to clone, install, and build it. The package name is free, Node is already a
requirement, and `npx pi-to-opencode` is the shortest path from "I want my
sessions" to a migrated session.

## What Changes

- Publish `pi-to-opencode` to the public npm registry, installable with `npx`.
- Add a tag-triggered publish workflow: verify the tag against the changelog,
  require the tag to be the trunk tip, run checks, publish with provenance,
  smoke the published package, and create a GitHub release.
- Fill the Deploy block in `AGENTS.md` with the release, deploy, smoke, and
  rollback commands.
- Add the MIT license and the package metadata npm needs.
- Keep `package.json` at `0.0.0` in the repository; the publish job writes the
  tag's version at build time.
- Document install and release in `README.md`, and add the npm registry to
  `ARCHITECTURE.md`.

## Capabilities

**New Capabilities**:

- `distribution`: install and run the published CLI without a clone, and release
  a version from a tag.

**Modified Capabilities**: none.

## Impact

- `package.json`, `LICENSE`, `README.md`, `CHANGELOG.md`.
- `.github/workflows/publish.yml`, `scripts/check-release.mjs`.
- `test/package.test.ts`, `test/release.test.ts`.
- `AGENTS.md`: Deploy block and the version fact.
- `ARCHITECTURE.md`: the npm registry as an external system.
- Decision: `adr/0003-publish-to-npm.md`.
- Credential: the human adds `NPM_TOKEN` to the repository secrets.
- Contract: the package name and the public CLI surface. No code behavior
  changes.

## Routing

0. **Observable behavior**: yes. A user can install and run the CLI without
   cloning the repository.
1. **Can it be undone easily?**: partly. The workflow can be reverted in one
   commit, but a published npm version is immutable after 72 hours and a taken
   package name stays taken. That is why this is L2 and not L1.
2. **Can a machine prove it correct?**: yes. A test packs the tarball, installs
   it, and runs the CLI; another checks that a tag must match the changelog.
3. **Does anything outside the change depend on it?**: yes. The public package
   name, its version stream, and the release workflow become a contract users
   and `npx` depend on.

Level: **L2**. It adds an external service, a credential, and a published
contract.

## Assumptions

| Assumption | Trigger to revisit |
|---|---|
| The name `pi-to-opencode` stays available and owned by this account. | The name is taken or transferred; publish under a scope. |
| MIT is the license. | A different license is required; change before the first publish. |
| The first published version is `0.1.0`. | The human wants a different starting version. |
| A granular npm token in `NPM_TOKEN` is the credential. | npm trusted publishing is configured; drop the secret. |
| The tag is cut from the trunk tip. | A hotfix needs a tag from a branch; revisit the rule first. |
| npm accepts the tarball with `version` written at publish time. | npm rejects the modified manifest; commit the version instead. |

## Out of scope

- A standalone binary, Homebrew, or another registry.
- Publishing from a local machine as the normal path.
- Automatic changelog generation or semantic-release.
- Unpublishing a bad version.

## Approval

- Gate: L2 ADR
- Approved by: Yauhen Pyl
- Approved at: 2026-12-12
- Artifact: adr/0003-publish-to-npm.md sha256:3677d9582b572aa7a7a07c47b58a48069d73f645675636ece429e28f392ff529
- Artifact: openspec/changes/publish-to-npm/proposal.md sha256:f7c49ddacb23918c40164122547cd5459d7909fdc5a0f6f8c691c12a82ea4927
- Words: "(none)"

## Approval

- Gate: L2 delta spec
- Approved by: Yauhen Pyl
- Approved at: 2026-12-12
- Artifact: openspec/changes/publish-to-npm/specs/distribution/spec.md sha256:59be96e95f50997f373f5877a57bc04a20b1df0f91fcac461fea3ae1bd1c8a57
- Artifact: openspec/changes/publish-to-npm/proposal.md sha256:f7c49ddacb23918c40164122547cd5459d7909fdc5a0f6f8c691c12a82ea4927
- Words: "(none)"
