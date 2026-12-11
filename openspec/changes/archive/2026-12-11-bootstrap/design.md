# Design: bootstrap scaffold

## Context

L2 change, `skip_specs: true`. The decision is recorded in
`adr/0001-node-typescript-cli.md`. This file covers the change-local shape: what
the scaffold contains and what it deliberately leaves open.

## Layout

```
src/cli.ts        entry point: parse the arguments, print usage, set an exit code
test/cli.test.ts  spawns the built CLI and checks exit codes and output
dist/             tsc output, ignored by git
```

The first feature change adds the session reader and the OpenCode storage
adapter beside `cli.ts`. The scaffold keeps those directories out until they have
behavior, so no empty module pretends to be an interface.

## CLI contract for now

- `pi-to-opencode --help` and `-h` print usage and exit 0.
- No arguments print usage and exit 0.
- Any other argument prints usage to stderr and exits 2.

The commands that list and migrate sessions arrive with the first feature
change, together with their delta spec.

## Build and checks

`tsc` compiles `src/` and `test/` into `dist/` as ES modules. Tests run on the
compiled output with the built-in `node:test` runner, so the test command proves
the same artifact `npm start` runs. ESLint and Prettier are the formatting gate.
`scripts/verify.sh` runs the three declared commands.

## CI

`.github/workflows/ci.yml` runs on every push and pull request on Ubuntu and
Windows with Node 22: `npm ci`, lint, build, test. The matrix covers the two
platforms pi runs on, and Windows is where path handling breaks first.

## Deliberately open

How the tool writes OpenCode's store. The store is currently SQLite; the first
feature change explores whether to write the schema directly, use an OpenCode
API, or import an export. The adapter boundary in the ADR exists so that this
choice stays out of the conversion code.
