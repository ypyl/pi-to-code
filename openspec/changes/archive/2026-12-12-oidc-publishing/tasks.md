# Tasks: switch npm publishing to OIDC

## 1. Change the workflow

- [ ] 1.1 Publish on Node 24, remove `registry-url` and `NODE_AUTH_TOKEN`, and
  keep `id-token: write`, the changelog check, and the trunk check.
  Verify: the workflow file has no token reference.
- [ ] 1.2 Skip the publish when the tag's version already exists.
  Verify: a rerun of an existing tag reaches the smoke step without an E409.
- [ ] 1.3 Wait for the version in the registry before `npx`.
  Verify: the smoke cannot fail only because the registry has not caught up.

## 2. Record the model

- [ ] 2.1 Update the Secrets fact in `AGENTS.md` and the npm credential fact in
  `REPO-FACTS.md`.
  Verify: neither names a stored token as the current path.
- [ ] 2.2 Mark ADR 0003 superseded and link ADR 0004 from the proposal.
  Verify: the ADR index shows 0003 superseded and 0004 proposed.

## 3. Finish

- [ ] 3.1 Run `review-change`, then `bash scripts/verify.sh`.
  Verify: no open item and exit 0.
- [ ] 3.2 Push, let CI pass, archive, merge, and delete the branch.
  Verify: green run for the merged tip and empty `openspec list`.
- [ ] 3.3 After the human configures the trusted publisher, release `0.1.1` and
  confirm it publishes without `NPM_TOKEN`.
  Verify: the Publish run is green and `npx pi-to-opencode@0.1.1 --help` works.
- [ ] 3.4 Delete the `NPM_TOKEN` secret and revoke the npm token.
  Verify: `gh secret list` has no `NPM_TOKEN`.
