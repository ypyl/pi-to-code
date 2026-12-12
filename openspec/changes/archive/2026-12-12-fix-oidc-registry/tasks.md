# Tasks: point npm at the registry for OIDC

- [x] 1. Add a step that appends `registry=https://registry.npmjs.org/` to the
  user `.npmrc` before install and publish.
  Verify: the workflow has the registry line and no token line.
- [x] 2. Run `bash scripts/verify.sh` and commit.
  Verify: exit 0.
- [x] 3. Merge, re-cut the 0.1.1 tag, and confirm the publish reaches npm.
  Verify: the Publish run is green and `npx pi-to-opencode@0.1.1 --help` works.
