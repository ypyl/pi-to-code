# Tasks: run the publish smoke outside the repository

- [x] 1. Change the smoke step to `cd` into a fresh `mktemp -d`.
  Verify: the step runs `npx` from a directory with no `package.json`.
- [x] 2. Run `bash scripts/verify.sh` and commit.
  Verify: exit 0.
- [x] 3. Merge; the next release proves the smoke green.
  Verify: a future Publish run reaches the GitHub release step.
