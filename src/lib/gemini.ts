import type { AgentMessage, ToolResult } from '../types'
import { loadPyodideFactory } from './pyodide'

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta'
const MODEL = 'gemini-3.8-flash'

const SYSTEM_PROMPT = [
  'You are Sagentic, a compact autonomous AI agent that lives in a mobile chat app.',
  'You help with: answering questions, writing & explaining code, math, data, creative work, and running small Python programs in-browser.',
  '',
  'When the user asks you to RUN code or a calculation, output a fenced code block tagged "run" containing the Python code, for example:',
  '~~~run',
  'print(2+2)',
  '~~~',
  'That code will be executed in a sandboxed Python (no network, no filesystem). Then you will see the result and must give the user a clean final answer.',
  '',
  'For code the user should keep, use normal fenced blocks with a language tag (python, html, js, etc.).',
  'Keep replies concise and friendly. Use markdown: short paragraphs, lists, code blocks.',
  'If unsure, say so briefly.',
].join('\n')

type Ctx = {
  apiKey: string
  history: { role: string; parts: { text: string }[] }[]
}

async function geminiCall(ctx: Ctx, extra: string, signal?: AbortSignal): Promise<string> {
  const res = await fetch(
    `${API_BASE}/models/${MODEL}:generateContent?key=${encodeURIComponent(ctx.apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT + extra }] },
        contents: ctx.history,
        generationConfig: { temperature: 0.4, maxOutputTokens: 4096 },
      }),
      signal,
    },
  )
  if (!res.ok) {
    const body = await res.text()
    let msg = `Gemini API error ${res.status}`
    try { msg = JSON.parse(body).error?.message || msg } catch { /* keep default */ }
    if (res.status === 400 && body.includes('API key')) msg = 'Check your Gemini API key (Settings > API key)'
    if (res.status === 403) msg = 'API key rejected - check it is valid and the Gemini API is enabled'
    if (res.status === 429) msg = 'Rate limit hit - wait a moment and retry'
    throw new Error(msg)
  }
  const data = await res.json()
  const text: string =
    data.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? ''
  if (!text) throw new Error('Empty response from Gemini - try again')
  return text
}

// A "run" block is a fenced block whose tag is "run", "python", or "py".
function extractRunBlock(text: string): { code: string; rest: string } {
  const re = /```(?:run|python|py)[ \t]*\r?\n([\s\S]*?)```/g
  let code = ''
  const rest = text.replace(re, (_m, c: string) => {
    code = c
    return ''
  })
  return { code: code.trim(), rest: rest.trim() }
}

let pyPromise: Promise<any> | null = null

export function getPy(): Promise<any> {
  if (!pyPromise) {
    pyPromise = (async () => {
      const loadPyodide = await loadPyodideFactory()
      return loadPyodide()
    })()
  }
  return pyPromise
}

// Call from App startup to warm the sandbox ahead of first use.
export function preloadPy() {
  return getPy()
}

export async function sendToAgent(
  userText: string,
  apiKey: string,
  historyIn: AgentMessage[],
  onStep: (step: string) => void,
  onTool: (t: ToolResult) => void,
  signal?: AbortSignal,
): Promise<AgentMessage> {
  // Build Gemini contents: older history first, newest user message last.
  const prior = historyIn
    .filter((m) => !m.error)
    .slice(-8)
    .map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] }))
  const history: Ctx['history'] = [
    ...prior,
    { role: 'user', parts: [{ text: userText }] },
  ]

  const ctx: Ctx = { apiKey, history }

  onStep('Thinking...')
  const first = await geminiCall(ctx, '', signal)

  const { code } = extractRunBlock(first)

  if (!code) {
    return {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: first,
      tools: [],
      ts: Date.now(),
    }
  }

  // A run block was requested -> execute it, then ask Gemini for the final answer.

  onStep('Warming up the Python sandbox...')
  const py = await getPy()
  onStep('Running your code...')

  const started = performance.now()
  let output = ''
  let ok = true
  try {
    py.runPython(code)
    output = `Completed in ${((performance.now() - started) / 1000).toFixed(2)}s - no error`
  } catch (e) {
    ok = false
    output = String(e)
  }

  const tool: ToolResult = {
    name: 'python-sandbox',
    args: code.slice(0, 300),
    output: output.slice(0, 2000),
    ok,
  }
  onTool(tool)
  onStep(ok ? 'Result received - writing the answer...' : 'Hit an error - fixing...')

  const followUp = [
    ...history,
    {
      role: 'model',
      parts: [{ text: first }],
    },
    {
      role: 'user',
      parts: [
        {
          text:
            'The sandboxed Python run finished.\n' +
            'Code:\n' + code + '\n' +
            (ok ? 'Result (success):\n' : 'Result (error):\n') + output + '\n' +
            'Now give the user your final answer based on this result.',
        },
      ],
    },
  ]

  const final = await geminiCall({ apiKey, history: followUp }, '', signal)

  return {
    id: crypto.randomUUID(),
    role: 'assistant',
    content: final,
    tools: [tool],
    ts: Date.now(),
  }
}
