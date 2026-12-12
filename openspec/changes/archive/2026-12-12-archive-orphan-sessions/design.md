# Design: archive sessions whose folder is gone

## Flag

```
migrate ... --directory <path>
```

The path must exist and be a directory. It is resolved at the start of the
command; a missing path is a usage error (exit 2), before any server call.

## Effective directory

For each selected session:

1. If the session has no working directory, or the directory does not exist, the
   effective directory is the archive directory when one was given. Otherwise
   the session is skipped as today.
2. If the directory exists, ask OpenCode to resolve its project. When the
   answer is a 404, the archive directory is used instead, if given. Any other
   error still fails the session.
3. Duplicate detection runs against the effective directory, so a rerun with the
   flag finds sessions that were archived and skips them.
4. The import uses the effective directory, and the original working directory
   goes into `metadata.pi.cwd`.

The duplicate check moves after the effective directory is known. For a normal
session that is still the same directory and the same request as today.

## Metadata

`metadata.pi` becomes:

```json
{ "sessionID": "...", "file": "...", "version": 3, "cwd": "C:\\original\\path" }
```

The existing duplicate check reads `sessionID` and is unaffected.

## Report

A session imported into the archive directory says so:

```
imported  <title>: 42 messages (archived at C:/Users/ypyl/pi-archive)
```

The dry run uses the same suffix with `would import`.

## Tests

- A missing-directory fixture with `--directory` imports into the archive and
  records the original path.
- The same fixture without the flag is skipped, as before.
- The fake server returns 404 for one directory; with the flag the session is
  archived, without it the session fails.
- A nonexistent `--directory` exits 2 with a usage error.
- A second run with the flag skips the archived session.
