# Design: migrate the rest of a pi session

## Context

`adr/0002-import-through-opencode-api.md` fixes the route: one projected
transcript per session to `/api/experimental/session/import`. This change widens
the mapping to content the first change reported and left behind.

Probes against OpenCode 2.5.1 confirmed:

- a user attachment arrives as `files: [{ data, mime, source: { type: "inline" } }]`;
- a tool result image arrives as `content: [{ type: "file", uri: "data:...", mime }]`;
- a shell message is stored and returned;
- a system message is stored but does not appear in the raw prompt context, so
  it is display-only;
- an assistant message needs `time.completed`, or the server drops it.

## Mapping

| pi content | OpenCode |
|---|---|
| user image part (`data`, `mimeType`) | user message `files` entry with base64 data and `source: inline` |
| tool result image part | tool state content entry `{ type: "file", uri: data URL, mime }` |
| `bashExecution` message | shell message with command, status, exit, and output |
| `context_edit` with `replacement: null` | the target entry is not imported |
| `context_edit` with any other replacement | counted as unsupported |
| system message | system notice, only with `--include-system-prompts` |
| `custom` entry | system notice with `description: pi custom: <type>` and the data as JSON |
| unknown entry type | system notice with `description: pi entry: <type>` and the entry as JSON |
| unknown message part | counted as unsupported |

A user message with images but no text is still imported, with empty text, so
the images are not lost. A context edit targets an entry id, so the mapper skips
the whole entry, including its tool results, before building messages.

System notices are `type: "system"` messages with a `description`. They are not
part of the prompt, which the raw context check confirmed. A custom or unknown
entry is preserved as JSON text; the notice is a record, not conversation.

## Flag

`migrate --include-system-prompts` turns system messages into notices. Default
off because a prompt is 1 to 73 KB and OpenCode supplies its own; the dry run
says how many are available when the flag is absent.

## Reporting

The report gains one line when extras were migrated:

```
migrated extras: 3 images, 1 shell execution, 1 context edit, 2 notices
```

`not migrated` now lists only unrecognized parts and unappliable context edits.

## Tests

- The fixture session gains a user image, a tool image, a shell command, a
  custom entry, an unknown entry, and a context edit that removes a message.
- Mapping tests assert each shape, the removed message, and the notice text.
- CLI tests assert the images and shell arrive in the import body, the removed
  message is absent, notices are present, and the flag adds the system prompt.
- The "unsupported content" test moves to an unrecognized part and a
  replacement context edit.
