import type { ParsedPiSession, PiContentPart, PiLine, PiMessage, PiUsage } from './types.js'
import {
  newID,
  type AssistantPart,
  type FileAttachment,
  type ImportInfo,
  type ImportMessage,
  type ModelRef,
  type ShellMessage,
  type SystemMessage,
  type TokenUsage,
  type ToolContentItem,
  type ToolFileContent,
} from '../opencode/types.js'

export interface MapOptions {
  projectID: string
  sessionID?: string
  includeSystemPrompts?: boolean
  directory?: string
}

export interface MappedSession {
  info: ImportInfo
  messages: ImportMessage[]
  unsupported: Record<string, number>
  extras: Record<string, number>
  systemPromptsSkipped: number
  title: string
  model?: ModelRef
}

interface ToolResult {
  content: ToolContentItem[]
  text: string
  isError: boolean
  timestamp: number
}

function add(unsupported: Record<string, number>, key: string, count = 1): void {
  unsupported[key] = (unsupported[key] ?? 0) + count
}

function messageTime(message: PiMessage, fallback: number): number {
  return typeof message.timestamp === 'number' && Number.isFinite(message.timestamp)
    ? message.timestamp
    : fallback
}

function entryTime(line: PiLine, fallback: number): number {
  if (typeof line.timestamp === 'number' && Number.isFinite(line.timestamp)) return line.timestamp
  if (typeof line.timestamp === 'string') {
    const parsed = Date.parse(line.timestamp)
    if (!Number.isNaN(parsed)) return parsed
  }
  return fallback
}

function parts(message: PiMessage): PiContentPart[] {
  return Array.isArray(message.content) ? message.content : []
}

function textOf(message: PiMessage): string {
  if (typeof message.content === 'string') return message.content
  return parts(message)
    .filter((part) => part.type === 'text' && typeof part.text === 'string')
    .map((part) => part.text ?? '')
    .filter((text) => text.length > 0)
    .join('\n\n')
}

function systemText(message: PiMessage): string {
  if (typeof message.content === 'string' && message.content.trim() !== '') return message.content
  const sections = message.sections ?? {}
  return Object.entries(sections)
    .filter(([, value]) => typeof value === 'string' && value !== '')
    .map(([name, value]) => `## ${name}\n${value}`)
    .join('\n\n')
}

function tokensOf(usage: PiUsage | undefined): TokenUsage {
  return {
    input: usage?.input ?? 0,
    output: usage?.output ?? 0,
    reasoning: usage?.reasoning ?? 0,
    cache: { read: usage?.cacheRead ?? 0, write: usage?.cacheWrite ?? 0 },
  }
}

function costOf(usage: PiUsage | undefined): number {
  if (usage?.cost === undefined) return 0
  if (typeof usage.cost === 'number') return usage.cost
  return (
    (usage.cost.input ?? 0) +
    (usage.cost.output ?? 0) +
    (usage.cost.cacheRead ?? 0) +
    (usage.cost.cacheWrite ?? 0)
  )
}

function finishOf(stopReason: string | undefined): string {
  switch (stopReason) {
    case 'stop':
      return 'stop'
    case 'length':
      return 'length'
    case 'toolUse':
    case 'tool_calls':
    case 'tool-calls':
      return 'tool-calls'
    case 'content_filter':
    case 'content-filter':
      return 'content-filter'
    case 'error':
      return 'error'
    default:
      return 'unknown'
  }
}

function extensionOf(mime: string): string {
  const subtype = mime.split('/')[1] ?? 'bin'
  return subtype.split('+')[0] ?? 'bin'
}

function imageAttachment(part: PiContentPart, index: number): FileAttachment | undefined {
  if (typeof part.data !== 'string' || typeof part.mimeType !== 'string') return undefined
  return {
    data: part.data,
    mime: part.mimeType,
    source: { type: 'inline' },
    name: `pi-image-${index}.${extensionOf(part.mimeType)}`,
  }
}

function imageFile(part: PiContentPart, index: number): ToolFileContent | undefined {
  if (typeof part.data !== 'string' || typeof part.mimeType !== 'string') return undefined
  return {
    type: 'file',
    uri: `data:${part.mimeType};base64,${part.data}`,
    mime: part.mimeType,
    name: `pi-image-${index}.${extensionOf(part.mimeType)}`,
  }
}

function notice(created: number, description: string, text: string): SystemMessage {
  return {
    id: newID('msg'),
    time: { created },
    type: 'system',
    text,
    description,
  }
}

export function mapSession(session: ParsedPiSession, options: MapOptions): MappedSession {
  const unsupported: Record<string, number> = {}
  const extras: Record<string, number> = {}
  const messages: ImportMessage[] = []
  const toolResults = new Map<string, ToolResult>()
  const callIds = new Set<string>()
  const removedEntryIds = new Set<string>()
  let systemPromptsSkipped = 0

  for (const line of session.lines) {
    if (line.type === 'context_edit') {
      if (line.replacement === null && typeof line.targetId === 'string') {
        removedEntryIds.add(line.targetId)
        add(extras, 'contextEdits')
      } else {
        add(unsupported, 'contextEdits')
      }
      continue
    }

    if (line.type !== 'message' || !line.message) continue
    const message = line.message

    if (message.role === 'assistant') {
      for (const part of parts(message)) {
        if (part.type === 'toolCall' && typeof part.id === 'string') callIds.add(part.id)
      }
    }

    if (message.role === 'toolResult' && typeof message.toolCallId === 'string') {
      const existing = toolResults.get(message.toolCallId)
      const content: ToolContentItem[] = []
      let imageIndex = 0
      for (const part of parts(message)) {
        if (part.type === 'text' && typeof part.text === 'string') {
          content.push({ type: 'text', text: part.text })
        } else if (part.type === 'image') {
          const file = imageFile(part, (imageIndex += 1))
          if (file) {
            content.push(file)
            add(extras, 'images')
          } else {
            add(unsupported, 'images')
          }
        }
      }
      const text = textOf(message)
      toolResults.set(message.toolCallId, {
        content:
          existing === undefined
            ? content.length > 0
              ? content
              : [{ type: 'text', text: '' }]
            : [...existing.content, ...content],
        text: existing && existing.text !== '' ? `${existing.text}\n${text}` : text,
        isError: message.isError === true,
        timestamp: messageTime(message, session.updatedAt),
      })
    }
  }

  for (const id of toolResults.keys()) {
    if (!callIds.has(id)) add(unsupported, 'orphanToolResults')
  }

  let currentModel: ModelRef | undefined
  let cost = 0
  const totals: TokenUsage = { input: 0, output: 0, reasoning: 0, cache: { read: 0, write: 0 } }

  for (const line of session.lines) {
    if (line.id !== undefined && removedEntryIds.has(line.id)) continue
    if (line.type === 'context_edit') continue

    if (line.type === 'model_change' && line.provider && line.modelId) {
      currentModel = { id: line.modelId, providerID: line.provider }
      continue
    }
    if (
      line.type === 'session' ||
      line.type === 'thinking_level_change' ||
      line.type === 'session_info'
    ) {
      continue
    }
    if (line.type === 'custom') {
      const created = entryTime(line, session.createdAt)
      messages.push(
        notice(
          created,
          `pi custom: ${line.customType ?? 'entry'}`,
          JSON.stringify(line.data ?? null),
        ),
      )
      add(extras, 'notices')
      continue
    }
    if (line.type !== 'message' || !line.message) {
      const created = entryTime(line, session.createdAt)
      messages.push(notice(created, `pi entry: ${line.type}`, JSON.stringify(line)))
      add(extras, 'notices')
      continue
    }

    const message = line.message
    const time = messageTime(message, session.createdAt)

    if (message.role === 'system') {
      if (options.includeSystemPrompts === true) {
        const text = systemText(message)
        if (text !== '') {
          messages.push({
            id: newID('msg'),
            time: { created: time },
            type: 'system',
            text,
            description: 'pi system prompt',
          })
          add(extras, 'systemPrompts')
        }
      } else {
        systemPromptsSkipped += 1
      }
      continue
    }

    if (message.role === 'bashExecution') {
      const output = message.output ?? ''
      const shellID = newID('sh')
      const shell: ShellMessage = {
        id: newID('msg'),
        time: { created: time, completed: time },
        type: 'shell',
        shellID,
        command: message.command ?? '',
        status: message.cancelled === true ? 'killed' : 'exited',
        output: { output, cursor: 0, size: output.length, truncated: message.truncated === true },
      }
      if (typeof message.exitCode === 'number') shell.exit = message.exitCode
      messages.push(shell)
      add(extras, 'shellExecutions')
      continue
    }

    if (message.role === 'toolResult') continue

    if (message.role === 'user') {
      const text = textOf(message)
      const files: FileAttachment[] = []
      let imageIndex = 0
      for (const part of parts(message)) {
        if (part.type !== 'image') continue
        const file = imageAttachment(part, (imageIndex += 1))
        if (file) {
          files.push(file)
          add(extras, 'images')
        } else {
          add(unsupported, 'images')
        }
      }
      if (text.trim() === '' && files.length === 0) continue
      messages.push({
        id: newID('msg'),
        time: { created: time },
        type: 'user',
        text,
        files,
        agents: [],
        metadata: { displayText: text },
      })
      continue
    }

    if (message.role !== 'assistant') {
      messages.push(notice(time, `pi message: ${message.role}`, JSON.stringify(message)))
      add(extras, 'notices')
      continue
    }

    if (message.provider && message.model) {
      currentModel = { id: message.model, providerID: message.provider }
    }
    const model = currentModel ?? { id: 'unknown', providerID: 'pi' }

    const content: AssistantPart[] = []
    for (const part of parts(message)) {
      if (part.type === 'text') {
        if (typeof part.text === 'string' && part.text.length > 0) {
          content.push({ type: 'text', text: part.text })
        }
        continue
      }
      if (part.type === 'thinking') {
        const thinking = part.text ?? part.thinking
        if (typeof thinking === 'string' && thinking.length > 0) {
          content.push({ type: 'reasoning', text: thinking, time: { created: time } })
        }
        continue
      }
      if (part.type === 'toolCall') {
        const id = typeof part.id === 'string' ? part.id : newID('msg')
        const name = typeof part.name === 'string' ? part.name : 'tool'
        const input =
          typeof part.arguments === 'object' &&
          part.arguments !== null &&
          !Array.isArray(part.arguments)
            ? part.arguments
            : {}
        const result = toolResults.get(id)
        const text = result?.text ?? ''
        const completed = result?.timestamp ?? time
        content.push({
          type: 'tool',
          id,
          name,
          executed: true,
          state:
            result?.isError === true
              ? {
                  status: 'error',
                  input,
                  error: { type: 'tool_error', message: text === '' ? 'Tool failed' : text },
                  content: result.content,
                }
              : {
                  status: 'completed',
                  input,
                  content: result?.content ?? [{ type: 'text', text: '' }],
                },
          time: { created: time, completed },
        })
        continue
      }
      if (part.type === 'image') {
        add(unsupported, 'images')
        continue
      }
      add(unsupported, 'unknownParts')
    }

    if (content.length === 0) continue
    const usage = message.usage
    const tokens = tokensOf(usage)
    const messageCost = costOf(usage)
    cost += messageCost
    totals.input += tokens.input
    totals.output += tokens.output
    totals.reasoning += tokens.reasoning
    totals.cache.read += tokens.cache.read
    totals.cache.write += tokens.cache.write
    messages.push({
      id: newID('msg'),
      time: { created: time, completed: time },
      type: 'assistant',
      agent: 'build',
      model,
      content,
      finish: finishOf(message.stopReason),
      cost: messageCost,
      tokens,
    })
  }

  const directory = (options.directory ?? session.cwd).replaceAll('\\', '/')
  const info: ImportInfo = {
    id: options.sessionID ?? newID('ses'),
    projectID: options.projectID,
    agent: 'build',
    cost,
    tokens: totals,
    time: { created: session.createdAt, updated: session.updatedAt },
    title: session.title,
    metadata: {
      pi: {
        sessionID: session.id,
        file: session.file,
        version: session.version,
        cwd: session.cwd,
      },
    },
    location: { directory },
  }
  if (currentModel) info.model = currentModel

  messages.push({
    id: newID('msg'),
    time: { created: session.updatedAt },
    type: 'idle',
    outcome: 'succeeded',
  })

  return {
    info,
    messages,
    unsupported,
    extras,
    systemPromptsSkipped,
    title: session.title,
    ...(currentModel === undefined ? {} : { model: currentModel }),
  }
}
