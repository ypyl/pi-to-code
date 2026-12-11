import type { ParsedPiSession, PiContentPart, PiMessage, PiUsage } from './types.js'
import {
  newID,
  type ImportInfo,
  type ImportMessage,
  type AssistantPart,
  type ModelRef,
  type TokenUsage,
  type ToolTextContent,
} from '../opencode/types.js'

export interface MappedSession {
  info: ImportInfo
  messages: ImportMessage[]
  unsupported: Record<string, number>
  title: string
  model?: ModelRef
}

interface ToolResult {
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

export function mapSession(
  session: ParsedPiSession,
  options: { projectID: string; sessionID?: string },
): MappedSession {
  const unsupported: Record<string, number> = {}
  const messages: ImportMessage[] = []
  const toolResults = new Map<string, ToolResult>()
  const callIds = new Set<string>()

  for (const line of session.lines) {
    if (line.type !== 'message' || !line.message) continue
    const message = line.message
    if (message.role === 'assistant') {
      for (const part of parts(message)) {
        if (part.type === 'toolCall' && typeof part.id === 'string') callIds.add(part.id)
      }
    }
    if (message.role === 'toolResult' && typeof message.toolCallId === 'string') {
      const existing = toolResults.get(message.toolCallId)
      const text = textOf(message)
      const images = parts(message).filter((part) => part.type === 'image').length
      add(unsupported, 'images', images)
      toolResults.set(message.toolCallId, {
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
    if (line.type === 'context_edit') {
      add(unsupported, 'contextEdits')
      continue
    }
    if (line.type === 'custom') {
      add(unsupported, 'customEntries')
      continue
    }
    if (line.type !== 'message' || !line.message) {
      add(unsupported, 'unknownEntries')
      continue
    }

    const message = line.message
    const time = messageTime(message, session.createdAt)

    if (message.role === 'system') {
      add(unsupported, 'systemMessages')
      continue
    }
    if (message.role === 'bashExecution') {
      add(unsupported, 'shellExecutions')
      continue
    }
    if (message.role === 'toolResult') continue

    if (message.role === 'user') {
      const text = textOf(message)
      add(unsupported, 'images', parts(message).filter((part) => part.type === 'image').length)
      if (text.trim() === '') continue
      messages.push({
        id: newID('msg'),
        time: { created: time },
        type: 'user',
        text,
        files: [],
        agents: [],
        metadata: { displayText: text },
      })
      continue
    }

    if (message.role !== 'assistant') {
      add(unsupported, 'unknownEntries')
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
        if (!result) add(unsupported, 'toolCallsWithoutResult')
        const text = result?.text ?? ''
        const completed = result?.timestamp ?? time
        const toolContent: ToolTextContent[] = [{ type: 'text', text }]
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
                  content: toolContent,
                }
              : { status: 'completed', input, content: toolContent },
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

  const directory = session.cwd.replaceAll('\\', '/')
  const info: ImportInfo = {
    id: options.sessionID ?? newID('ses'),
    projectID: options.projectID,
    agent: 'build',
    cost,
    tokens: totals,
    time: { created: session.createdAt, updated: session.updatedAt },
    title: session.title,
    metadata: { pi: { sessionID: session.id, file: session.file, version: session.version } },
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
    title: session.title,
    ...(currentModel === undefined ? {} : { model: currentModel }),
  }
}
