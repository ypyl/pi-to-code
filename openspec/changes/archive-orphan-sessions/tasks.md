# Tasks: archive sessions whose folder is gone

## 1. Add the option

- [ ] 1.1 Parse `--directory <path>` in `migrate` and reject a path that is not
  an existing directory.
  Verify: a CLI test exits 2 for a missing path.
- [ ] 1.2 Resolve the effective directory for each session: original, archive,
  or skip; fall back on a 404 from the location lookup.
  Verify: tests cover the missing directory and the unresolvable location.
- [ ] 1.3 Record the original working directory in session metadata.
  Verify: a mapping test asserts `metadata.pi.cwd`.

## 2. Report and document

- [ ] 2.1 Mark archived imports in the report and the dry run.
  Verify: the CLI output carries the archive suffix.
- [ ] 2.2 Update `README.md` and `CHANGELOG.md`.
  Verify: the README shows the flag and the archive case.

## 3. Finish

- [ ] 3.1 Run `review-change`, then `bash scripts/verify.sh`.
  Verify: no open item and exit 0.
- [ ] 3.2 Push, let CI pass, archive, merge, and delete the branch.
  Verify: green run for the merged tip and empty `openspec list`.
