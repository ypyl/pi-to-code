# Architecture

Last verified: 2026-12-12, at the `publish-to-npm` change.

pi-to-opencode is a local console application that reads pi session files and
imports them into a running OpenCode service on the same machine. It is
installed from npm and runs with `npx`.

## Context

```mermaid
flowchart LR
  user["User<br/>[Person]"]
  tool["pi-to-opencode<br/>[Software system]"]
  pi["pi sessions<br/>[External store: JSONL under the home directory]"]
  oc["OpenCode service<br/>[External system]"]
  db[("OpenCode history<br/>[Store: SQLite]")]
  npm["npm registry<br/>[External system: public package]"]

  user -->|"installs and runs with npx"| npm
  npm -->|"serves the CLI package"| tool
  user -->|"runs commands"| tool
  tool -->|"reads transcripts"| pi
  tool -->|"imports sessions over localhost HTTP"| oc
  oc -->|"reads and writes"| db
```

## Containers

```mermaid
flowchart TB
  user["User<br/>[Person]"]

  subgraph cli["pi-to-opencode<br/>[Container: Node.js CLI]"]
    list["list command"]
    migrate["migrate command"]
    client["OpenCode API client"]
    read["pi session reader"]
  end

  npm["npm registry<br/>[External system]"]
  piStore[("pi sessions<br/>[Store: JSONL]")]
  service["OpenCode service<br/>[External system: HTTP API]"]
  opencodeDB[("opencode.db<br/>[Store: SQLite]")]

  user -->|"npx"| npm
  npm -->|"package tarball"| cli
  user -->|"CLI arguments"| list
  user -->|"CLI arguments"| migrate
  read -->|"reads JSONL from the home directory"| piStore
  list --> read
  migrate --> read
  migrate --> client
  client -->|"GET /api/info, /api/location, /api/session<br/>POST /api/experimental/session/import<br/>HTTP + Basic auth on loopback"| service
  service -->|"SQLite"| opencodeDB
```

## Legend

| Shape | C4 element |
|---|---|
| Rounded box | Person |
| Box | Container or software system |
| Cylinder | Store |
| Arrow with a label | Relationship, labelled with what crosses it and the protocol |

## Containers

| Container | Responsibility | Path | Technology |
|---|---|---|---|
| pi-to-opencode CLI | Lists pi sessions and imports selected ones; dry run by default | `src/` | TypeScript on Node 22.20+, no runtime dependencies |
| npm registry | Serves the published CLI to `npx` | `.github/workflows/publish.yml` | Public npm package `pi-to-opencode` |
| pi sessions | Source transcripts, read-only | `~/.pi/agent/sessions/` | JSONL, version 3 |
| OpenCode service | Target API; resolves the project and stores imported sessions | Started by the OpenCode desktop app | OpenCode 2.5, HTTP on loopback |
| OpenCode history | Durable session store, owned by OpenCode | `~/.local/share/opencode/opencode.db` | SQLite |

## Interfaces

- The package is public as `pi-to-opencode`; `npx` runs the `bin` entry, which
  is the built CLI.
- A release is a tag `pi-to-opencode-v<semver>`; the publish workflow checks the
  changelog and the trunk tip, publishes with provenance, and smokes `npx`. The
  publish job authenticates with npm trusted publishing over OIDC, not a stored
  token.
- The CLI reads `~/.local/state/opencode/service.json` for the service URL and
  password, and falls back to `opencode api get /api/info` for the URL.
- The import body follows OpenCode's projected session format: one info object
  and an ordered message array, with text, reasoning, tool, idle, shell, and
  system messages.
- Every request is loopback only. The password is never printed or passed on a
  command line.

## Open questions

- OpenCode's import route is marked experimental. A release that reshapes it
  needs a new decision, not a patch.

## Links

- `adr/0001-node-typescript-cli.md`: the stack.
- `adr/0002-import-through-opencode-api.md`: why the API instead of the database.
- `adr/0003-publish-to-npm.md`: why npm and how a release is cut.
- `openspec/specs/session-migration/spec.md`: the migration behavior.
- `openspec/specs/distribution/spec.md`: install and release behavior.
