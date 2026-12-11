import { randomBytes } from 'node:crypto'

export interface ModelRef {
  id: string
  providerID: string
  variant?: string
}

export interface TokenUsage {
  input: number
  output: number
  reasoning: number
  cache: { read: number; write: number }
}

export interface ImportInfo {
  id: string
  projectID: string
  agent?: string
  model?: ModelRef
  cost: number
  tokens: TokenUsage
  time: { created: number; updated: number }
  title?: string
  metadata?: Record<string, unknown>
  location: { directory: string }
}

export interface TextContent {
  type: 'text'
  text: string
}

export interface ReasoningContent {
  type: 'reasoning'
  text: string
  time?: { created: number }
}

export interface ToolTextContent {
  type: 'text'
  text: string
}

export type ToolState =
  | { status: 'completed'; input: Record<string, unknown>; content: ToolTextContent[] }
  | {
      status: 'error'
      input: Record<string, unknown>
      error: { type: string; message: string }
      content: ToolTextContent[]
    }

export interface ToolContent {
  type: 'tool'
  id: string
  name: string
  executed: boolean
  state: ToolState
  time: { created: number; completed?: number }
}

export type AssistantPart = TextContent | ReasoningContent | ToolContent

export interface UserMessage {
  id: string
  time: { created: number }
  type: 'user'
  text: string
  files: unknown[]
  agents: unknown[]
  metadata?: Record<string, unknown>
}

export interface AssistantMessage {
  id: string
  time: { created: number; completed?: number }
  type: 'assistant'
  agent: string
  model: ModelRef
  content: AssistantPart[]
  finish: string
  cost: number
  tokens: TokenUsage
}

export interface IdleMessage {
  id: string
  time: { created: number }
  type: 'idle'
  outcome: 'succeeded' | 'failed' | 'interrupted'
}

export type ImportMessage = UserMessage | AssistantMessage | IdleMessage

export function newID(prefix: 'ses' | 'msg'): string {
  return `${prefix}_${randomBytes(10).toString('hex')}`
}
