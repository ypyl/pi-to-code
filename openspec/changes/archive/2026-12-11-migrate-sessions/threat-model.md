# Threat model: migrate pi sessions into OpenCode

Scope: a local console app that reads pi session files and posts them to the
OpenCode service on localhost. One user, one machine, no hosted service.

## Assets

- pi session transcripts: personal conversation content, tool output, file
  paths, and anything the user pasted.
- OpenCode's existing history: the import must not overwrite or corrupt it.
- The OpenCode service password in `service.json`: grants access to the local
  API and every session.
- The pi session files themselves: read-only input.

## Entry points and trust boundaries

1. The user runs the CLI and names sessions; pi files are read from the home
   directory.
2. pi transcript content is untrusted data: arbitrary text, paths, and commands
   the agent once displayed. It must stay data.
3. The CLI talks to the OpenCode service over loopback HTTP with Basic auth.
4. The CLI reads `service.json` from the user's state directory.

## Threats

| # | Threat | Path | Likelihood | Impact | Mitigation |
|---|---|---|---|---|---|
| 1 | The service password leaks through output, an error, or a process list | service file, logs | Low | High | Read the password from the file, never print it, never accept it on the command line, and send it only in the Authorization header. |
| 2 | `--server` points at a remote host and sends transcripts and the password there | CLI flag | Low | High | Refuse a non-loopback server with a clear message. Remote migration is not supported. |
| 3 | Transcript text is interpreted as a command, path, or query | mapping | Low | High | Transcript values are copied into text, reasoning, and tool-result fields. They never become a path, command, or id. |
| 4 | An imported session overwrites an existing one | import call | Low | High | Generate a fresh session id for every import; the API rejects an existing id rather than replacing it. |
| 5 | A retry imports the same session twice | duplicate check | Medium | Low | Store the pi id in `metadata.pi.sessionID` and skip a session that already carries it. |
| 6 | A batch fails halfway and leaves the user unsure what landed | batch | Medium | Medium | Import one session per request, report each outcome, and exit non-zero when any session failed. |
| 7 | A huge transcript exhausts memory | parser | Low | Low | Read one session at a time and mark the whole-file read as a shortcut with an upgrade trigger. |
| 8 | A session's working directory is gone or outside the user's home | location | Medium | Low | Require an existing absolute directory; skip it with the reason and import nothing. |

## Accepted risks

| Risk | Why accepted | Who accepted | Revisit when |
|---|---|---|---|
| A malicious local user can read the service file and both stores | The tool runs with the user's permissions; there is no privilege boundary to defend. | Yauhen Pyl | The tool gains a service, a shared machine, or a second account. |
| Imported assistant text may contain instructions that a later resume feeds back to a model | The migration copies history as data and does not execute tool calls. This is the same trust the user already gives their old sessions. | Yauhen Pyl | The tool adds an automatic resume or replay feature. |
| OpenCode renders imported markdown | Rendering is OpenCode's responsibility and its output is local. | Yauhen Pyl | The tool exports sessions to a shared page. |
