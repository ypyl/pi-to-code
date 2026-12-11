# session-migration Specification

## Purpose

Move a pi user's conversation history into OpenCode, so switching agents does
not mean starting with an empty list of sessions.

## ADDED Requirements

### Requirement: Show the available pi sessions

The tool SHALL list every pi session it can find, with a title, the working
directory the session belongs to, when it last changed, and how many messages it
holds.

#### Scenario: List shows sessions from more than one project

- **WHEN** the user lists sessions and pi has sessions in two different working
  directories
- **THEN** the list shows both sessions with their own working directory

#### Scenario: The newest session comes first

- **WHEN** the user lists sessions
- **THEN** the session with the most recent message appears above older ones

### Requirement: Narrow the list by working directory

The tool SHALL restrict the list to sessions whose working directory matches a
path the user supplies.

#### Scenario: List filters to one working directory

- **WHEN** the user lists sessions for one working directory
- **THEN** no session from another directory appears

### Requirement: Machine-readable listing

The tool SHALL produce the list as JSON when the user asks for it, with the same
fields as the readable list.

#### Scenario: List prints JSON on request

- **WHEN** the user lists sessions and asks for JSON
- **THEN** the output parses as JSON and carries one entry per session

### Requirement: Choose what to migrate

The tool SHALL migrate exactly the sessions the user selects: named sessions,
every session, or every session in one working directory.

#### Scenario: Migration imports the named sessions only

- **WHEN** the user names one pi session to migrate
- **THEN** that session is imported and the other sessions are not

### Requirement: Show the plan before writing

Unless the user asks to apply, the tool SHALL write nothing and SHALL report,
for every selected session, whether it would be imported or skipped and the
reason for a skip.

#### Scenario: Dry run reports the plan and writes nothing

- **WHEN** the user runs a migration without asking to apply
- **THEN** the output says what would happen and OpenCode receives no import

### Requirement: Import a conversation in order

When the user applies a migration, the tool SHALL import the session into
OpenCode with its user messages, assistant text, model reasoning, and tool calls
with their results, in the order they occurred in pi.

#### Scenario: A migrated conversation keeps its messages in order

- **WHEN** a session with user and assistant turns is imported
- **THEN** OpenCode holds those turns in the original order

#### Scenario: Tool results stay with their calls

- **WHEN** an assistant turn calls a tool and the result follows
- **THEN** the imported tool call carries that result

### Requirement: Keep the session's identity

The imported session SHALL keep the source title, the time the session started,
and the model that produced each assistant message.

#### Scenario: The imported session keeps its title and model

- **WHEN** a session with a name and a model is imported
- **THEN** OpenCode shows that name and records that model on its assistant
  messages

### Requirement: Do not import the same session twice

A pi session that is already present in OpenCode SHALL be skipped, and a second
run over it SHALL write nothing.

#### Scenario: Second migration skips a known session

- **WHEN** the user migrates a session that was already imported
- **THEN** the run reports it as already migrated and OpenCode receives no
  import

### Requirement: Skip a session whose working directory is gone

A session whose working directory no longer exists SHALL be skipped and the
skip reason SHALL name the missing directory.

#### Scenario: A missing working directory is skipped

- **WHEN** the user migrates a session whose working directory was deleted
- **THEN** the run skips it, says the directory is missing, and imports nothing

### Requirement: Stop before writing when OpenCode is unreachable

The tool SHALL confirm that the OpenCode service answers before it imports any
session, and SHALL exit non-zero without writing when it cannot reach the
service.

#### Scenario: Unreachable OpenCode stops the run

- **WHEN** OpenCode is not running
- **THEN** the migration command exits non-zero and no session is imported

### Requirement: Report what cannot be migrated

The tool SHALL report, for each imported session, how many pieces of content it
did not migrate, covering images, shell executions, context edits, and system
prompts.

#### Scenario: Unsupported content is counted and reported

- **WHEN** a session contains content the tool does not migrate
- **THEN** the output reports how many pieces were left behind

### Requirement: Never modify the source

The tool SHALL treat pi's session files as read-only and SHALL leave them
unchanged after a migration.

#### Scenario: Migration leaves the pi session file unchanged

- **WHEN** a session is imported
- **THEN** its pi file has the same bytes it had before
