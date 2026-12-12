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

export interface ToolFileContent {
  type: 'file'
  uri: string
  mime: string
  name?: string
}

export type ToolContentItem = ToolTextContent | ToolFileContent

export type ToolState =
  | { status: 'completed'; input: Record<string, unknown>; content: ToolContentItem[] }
  | {
      status: 'error'
      input: Record<string, unknown>
      error: { type: string; message: string }
      content: ToolContentItem[]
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

export interface FileAttachment {
  data: string
  mime: string
  source: { type: 'inline' }
  name?: string
}

export interface UserMessage {
  id: string
  time: { created: number }
  type: 'user'
  text: string
  files: FileAttachment[]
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

export interface ShellMessage {
  id: string
  time: { created: number; completed?: number }
  type: 'shell'
  shellID: string
  command: string
  status: 'running' | 'exited' | 'timeout' | 'killed'
  exit?: number
  output: { output: string; cursor: number; size: number; truncated: boolean }
}

export interface SystemMessage {
  id: string
  time: { created: number }
  type: 'system'
  text: string
  description?: string
}

export interface IdleMessage {
  id: string
  time: { created: number }
  type: 'idle'
  outcome: 'succeeded' | 'failed' | 'interrupted'
}

export type ImportMessage =
  UserMessage | AssistantMessage | ShellMessage | SystemMessage | IdleMessage

export function newID(prefix: 'ses' | 'msg' | 'sh'): string {
  return `${prefix}_${randomBytes(10).toString('hex')}`
}
