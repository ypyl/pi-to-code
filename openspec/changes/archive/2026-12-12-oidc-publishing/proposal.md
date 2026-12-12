# Switch npm publishing to OIDC (L2)

## Why

The release workflow authenticates to npm with a long-lived token that bypasses
2FA. npm is restricting those tokens: account changes from August 2026 and
direct publishing from January 2027. The package now exists, so npm trusted
publishing is available and removes the secret entirely.

## What Changes

- Configure npm trusted publishing for `ypyl/pi-to-code` and `publish.yml`.
- Publish from the workflow with the OIDC identity, no `NPM_TOKEN`.
- Run the publish job on Node 24, whose npm CLI supports trusted publishing.
- Skip a publish when the tag's version already exists, so a rerun is safe.
- Wait for the version in the registry before smoking `npx`.
- Delete the `NPM_TOKEN` secret and revoke the token after a successful release.
- Record the new credential model in `AGENTS.md` and `REPO-FACTS.md`.

No product behavior changes: install and migration are untouched, so
`skip_specs: true`. The distribution requirement that a release installs with
`npx` stays intact.

## Capabilities

**New Capabilities**: none.

**Modified Capabilities**: none. The change is the release credential.

## Impact

- `.github/workflows/publish.yml`: remove the token, use Node 24, drop
  `registry-url`, add the idempotent publish and the registry wait.
- `adr/0004-oidc-trusted-publishing.md`, and ADR 0003 marked superseded.
- `AGENTS.md`: the Secrets fact.
- `REPO-FACTS.md`: the npm credential fact.
- Credential: the human configures the trusted publisher on npmjs.com.
- No dependency, no code, no user-facing behavior.

## Routing

0. **Observable behavior**: none. The same tag publishes the same package; only
   the credential changes.
1. **Can it be undone easily?**: yes. Re-add a token secret and the env line if
   OIDC fails; nothing is published by the change itself.
2. **Can a machine prove it correct?**: yes. The next release publishes through
   OIDC with provenance, and a rerun skips the existing version.
3. **Does anything outside the change depend on it?**: yes. The npm trusted
   publisher record names this repository and workflow file, and npm requires
   CLI 11.5.1 or newer. That is a contract with an external service.

Level: **L2**. It changes the release credential and an external trust
configuration, with no spec delta.

## Assumptions

| Assumption | Trigger to revisit |
|---|---|
| npm trusted publishing accepts the existing package and workflow. | npm requires an environment or a different workflow name; update both sides together. |
| Node 24's bundled npm supports OIDC. | npm on Node 24 is older than 11.5.1; install npm 11 explicitly. |
| The trusted publisher is configured before the next release. | A release fails with a 401/403; configure and retry, no code change. |
| `0.1.1` is the verification release. | A different version is chosen; the mechanism is the same. |

## Out of scope

- An npm environment with approval rules.
- Staged publishing as the normal path for every release.
- A bot account or a second publisher.

## Approval

- Gate: L2 ADR
- Approved by: Yauhen Pyl
- Approved at: 2026-12-12
- Artifact: adr/0004-oidc-trusted-publishing.md sha256:2774adbed1ad280a18be3363e39cc81f9f25ad7fdcbafa682daf5482cf506352
- Artifact: openspec/changes/oidc-publishing/proposal.md sha256:5a47c79098045d5330b1b8c53e104992b0b24acfdc0a074c4f3f85bff014a77e
- Words: "(none)"
