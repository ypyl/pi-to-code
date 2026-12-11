# Conventions

How the code is written here. One rule per heading, two lines each, and a rule
with no trigger is ignored. The ownership rule and how to add one are in
`AGENTS.md` under **Files**.

## Formatting and naming

Prettier owns the layout: two spaces, single quotes, no semicolons, 100 columns.
`npm run lint` fails on an unformatted file; run `npx prettier --write .` first.

Source files are kebab-case (`session-reader.ts`), exported functions and values
are camelCase, and types are PascalCase.

## Error handling and logging

A failed command writes one line to stderr naming the file or argument that
failed and exits non-zero; a usage error exits 2.

Logs and errors never print session content. They print counts, paths, and ids.

## Testing

Tests live in `test/`, compile with the sources, and run on `dist/` with
`node:test`; a test of the CLI spawns `dist/src/cli.js`.

Every behavior change adds a test that fails before the code and passes after.

## Dependencies

Runtime dependencies stay at zero until an ADR adds one.

A development dependency is named in the proposal of the change that adds it, so
the decision is on the record without a second gate.

## Repository

Ignore build output by a path anchored at the repository root: `/dist/`, never
`dist/`. An unanchored pattern also matches a directory of that name deeper in
the tree, so a build can drop files a page loads and still succeed on the machine
that already has them.
