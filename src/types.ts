export type ToolResult = {
  name: string
  args: string
  output: string
  ok: boolean
}

export type AgentMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  steps?: string[]
  tools?: ToolResult[]
  error?: string
  ts: number
}
