# session-migration Specification

## MODIFIED Requirements

### Requirement: Skip a session whose working directory is gone

The tool SHALL skip a session whose working directory no longer exists when no
archive directory was given, and the skip reason SHALL name the missing
directory.

#### Scenario: A missing working directory is skipped

- **WHEN** the user migrates a session whose working directory was deleted and
  names no archive directory
- **THEN** the run skips it, says the directory is missing, and imports nothing

## ADDED Requirements

### Requirement: Archive a session whose directory is gone

When the user names an existing directory for archived sessions, the tool SHALL
import a session whose working directory no longer exists, or that OpenCode
cannot resolve, into that directory, and SHALL record the original working
directory with the session.

#### Scenario: A session without its directory is archived

- **WHEN** the user migrates a session whose working directory was deleted and
  names an existing archive directory
- **THEN** the session is imported into that directory and the original path is
  recorded

#### Scenario: A location OpenCode cannot resolve is archived too

- **WHEN** a session's working directory exists but OpenCode reports that it
  cannot resolve it, and an archive directory was named
- **THEN** the session is imported into the archive directory instead of failing

#### Scenario: The archive directory must exist

- **WHEN** the user names an archive directory that does not exist
- **THEN** the command exits with a usage error and imports nothing
