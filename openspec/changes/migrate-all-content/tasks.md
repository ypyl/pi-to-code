# Tasks: migrate the rest of a pi session

## 1. Widen the mapping

- [ ] 1.1 Map user images and tool-result images with their media type.
  Verify: a mapping test finds both images in the imported message shapes.
- [ ] 1.2 Map a direct shell execution to a shell message with command, exit,
  and output.
  Verify: a mapping test asserts the command and output.
- [ ] 1.3 Apply a context edit that removes a message and count the ones that
  cannot be applied.
  Verify: a mapping test shows the removed message is absent.
- [ ] 1.4 Preserve custom and unknown entries as system notices, and system
  prompts only when asked.
  Verify: mapping tests cover the default and the flag.

## 2. Wire the command

- [ ] 2.1 Add `--include-system-prompts` to `migrate` and pass it to the mapper.
  Verify: a CLI test shows the prompt notice only with the flag.
- [ ] 2.2 Report migrated extras and shrink the not-migrated list.
  Verify: the CLI output names images, shell, context edits, and notices.

## 3. Update the tests

- [ ] 3.1 Extend the fixture with an image, a shell command, a context edit, a
  custom entry, and an unknown entry.
  Verify: the existing suite still passes with the wider fixture.
- [ ] 3.2 Add CLI tests for images, shell steps, removed messages, notices, and
  the system prompt flag.
  Verify: `npm test` passes with the new cases.

## 4. Document and finish

- [ ] 4.1 Update `README.md` and `CHANGELOG.md` for the wider migration.
  Verify: the README names the flag and the new content.
- [ ] 4.2 Run `review-change`, then `bash scripts/verify.sh`.
  Verify: no open review item and exit 0.
- [ ] 4.3 Push, let CI pass, archive, merge, and delete the branch.
  Verify: a green run for the merged tip and empty `openspec list`.
