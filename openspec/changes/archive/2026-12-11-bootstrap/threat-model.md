# Threat model

L2 bootstrap. Scope: the console app that will read pi sessions and write
OpenCode storage. No migration code exists yet, so this model names the threats
the first feature change must answer.

## Assets

- pi session transcripts: personal conversation content, tool output, file
  paths, possibly secrets a user pasted.
- OpenCode's local session store: its integrity matters more than its secrecy;
  a bad write can destroy existing history.
- The user's pi files: read-only for this tool.

## Entry points and trust boundaries

1. Local user runs `pi-to-opencode`.
2. The tool reads pi JSONL files from the user's home directory. Transcript
   content is untrusted input: it is arbitrary text, including paths and
   commands the agent once displayed.
3. The tool writes OpenCode's local store, either through its schema or its API.
4. Output goes to the terminal. Logs and errors cross no network boundary.

There is one user, one machine, and no service. Authentication and
authorization are not in scope; a local user who can run the tool already owns
both stores.

## Threats

| # | Threat | Path | Likelihood | Impact | Mitigation |
|---|---|---|---|---|---|
| 1 | A bad write corrupts or destroys existing OpenCode history | adapter write | Medium | High | Copy the store before the first write, write in one transaction, refuse to overwrite an existing session id, and report collisions in the dry run. |
| 2 | Transcript content leaks through logs or error messages | terminal output | Medium | Medium | Log counts, paths, and ids, never message text. Errors name the file and offset only. |
| 3 | A path from a transcript becomes a filesystem destination | JSONL `cwd` field | Low | High | Never turn transcript strings into write paths. Destinations come from OpenCode's own location, and the project is matched from the validated working directory. |
| 4 | A migrated assistant message carries injected instructions that run on resume | OpenCode resume | Low | Medium | Migration copies history as data. The first feature change documents that resuming an old session can feed the model text it once wrote, and the tool does not execute tool calls while migrating. |
| 5 | A very large transcript exhausts memory | JSONL parse | Low | Low | Stream the file line by line; do not load a whole session into memory. |
| 6 | Session ids collide with existing OpenCode sessions | id mapping | Low | High | Generate fresh destination ids, keep the pi id as source metadata, and never reuse a destination id found in the store. |

## Accepted risks

| Risk | Why accepted | Who accepted | Revisit when |
|---|---|---|---|
| A local malicious user can read and rewrite both stores | The tool runs with the user's own permissions; there is no privilege boundary to defend. | Yauhen Pyl | The tool gains a service, a shared machine, or a second account. |
| Migrated history can contain personal data | That is the data the user asked to move, and it stays on the machine. The repository never receives it. | Yauhen Pyl | The tool offers export, sharing, or a hosted mode. |
