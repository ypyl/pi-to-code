export interface PiContentPart {
  type: string
  text?: string
  thinking?: string
  id?: string
  name?: string
  arguments?: Record<string, unknown>
  data?: string
  mimeType?: string
}

export interface PiUsageCost {
  input?: number
  output?: number
  cacheRead?: number
  cacheWrite?: number
}

export interface PiUsage {
  input?: number
  output?: number
  reasoning?: number
  cacheRead?: number
  cacheWrite?: number
  cost?: number | PiUsageCost
}

export interface PiMessage {
  role: string
  content: string | PiContentPart[] | null
  timestamp?: number
  provider?: string
  model?: string
  usage?: PiUsage
  stopReason?: string
  toolCallId?: string
  toolName?: string
  isError?: boolean
  command?: string
  output?: string
  exitCode?: number
  cancelled?: boolean
  truncated?: boolean
  sections?: Record<string, string>
}

export interface PiLine {
  type: string
  version?: number
  id?: string
  timestamp?: string | number
  cwd?: string
  provider?: string
  modelId?: string
  name?: string
  targetId?: string
  replacement?: string | null
  customType?: string
  data?: unknown
  message?: PiMessage
}

export interface ParsedPiSession {
  id: string
  file: string
  cwd: string
  version: number
  createdAt: number
  updatedAt: number
  title: string
  messageCount: number
  lines: PiLine[]
}

export interface ParseFailure {
  file: string
  message: string
}

export interface DiscoverResult {
  sessions: ParsedPiSession[]
  failures: ParseFailure[]
}
