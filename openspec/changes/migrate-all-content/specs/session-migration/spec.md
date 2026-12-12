# session-migration Specification

## MODIFIED Requirements

### Requirement: Report what cannot be migrated

The tool SHALL report, for each session, only the content it cannot represent:
message parts it does not recognize and context edits it cannot apply.

#### Scenario: Unsupported content is counted and reported

- **WHEN** a session contains an unrecognized message part or a context edit the
  tool cannot apply
- **THEN** the output reports how many pieces were left behind

## ADDED Requirements

### Requirement: Migrate images

The tool SHALL migrate images a user attached and images a tool returned, with
their media type.

#### Scenario: Images arrive with their messages

- **WHEN** a session has an image the user attached and a tool result that
  returned an image
- **THEN** both images are present in OpenCode

### Requirement: Migrate shell executions

The tool SHALL migrate commands the user ran directly in pi as shell steps with
their command, exit code, and output.

#### Scenario: Shell commands arrive as shell steps

- **WHEN** a session records a command run outside the assistant
- **THEN** OpenCode shows a shell step with that command and its output

### Requirement: Apply context edits

The tool SHALL apply a pi context edit that removes a message, so a message the
user removed from the context is not imported.

#### Scenario: A removed message stays removed

- **WHEN** a pi session removes one of its messages from context
- **THEN** the imported conversation does not contain that message

### Requirement: Preserve session events

The tool SHALL preserve custom entries and unrecognized entry types as session
notices that are not part of the conversation sent to the model.

#### Scenario: Session events are preserved as notices

- **WHEN** a session contains a custom entry or an entry type the tool does not
  recognize
- **THEN** OpenCode holds a notice for it and the conversation text is unchanged

### Requirement: Preserve system prompts on request

The tool SHALL preserve pi system prompts as session notices when the user asks
for them, and SHALL leave them out otherwise.

#### Scenario: System prompts are preserved on request

- **WHEN** the user migrates with system prompts enabled
- **THEN** each session holds its pi system prompt as a notice
