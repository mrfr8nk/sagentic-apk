import { useEffect, useRef, useState } from 'react'
import { AgentMessage, ToolResult } from './types'
import { sendToAgent, preloadPy } from './lib/gemini'
import { MessageBubble } from './components/MessageBubble'
import { SettingsModal } from './components/SettingsModal'
import {
  Send, Settings, Sparkles, Bot, Plus, Trash,
  ChevronDown, ChevronUp, X, Play, Square,
} from 'lucide-react'

const LS_KEY = 'sagentic_api_key'
const LS_CONV = 'sagentic_conversation'

export default function App() {
  const [messages, setMessages] = useState<AgentMessage[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [apiKeys, setApiKeys] = useState<string>(localStorage.getItem(LS_KEY) ?? '')
  const [steps, setSteps] = useState<string[]>([])
  const [tools, setTools] = useState<ToolResult[]>([])
  const abortRef = useRef<AbortController | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  // load conversation
  useEffect(() => {
    const saved = localStorage.getItem(LS_CONV)
    if (saved) {
      try { setMessages(JSON.parse(saved)) } catch { /* ignore */ }
    }
    // warm the Python sandbox ahead of first use
    preloadPy().catch(() => { /* first run will show a step */ })
  }, [])

  // save conversation
  useEffect(() => {
    if (messages.length) localStorage.setItem(LS_CONV, JSON.stringify(messages.slice(-30)))
  }, [messages])

  // auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, steps, tools, busy])

  const handleSend = async (text?: string) => {
    const msg = (text ?? input).trim()
    if (!msg || busy) return
    setInput('')
    const userMsg: AgentMessage = { id: crypto.randomUUID(), role: 'user', content: msg, ts: Date.now() }
    setMessages((p) => [...p, userMsg])

    const key = apiKeys.split('\n')[0]?.trim()
    if (!key) {
      const err: AgentMessage = {
        id: crypto.randomUUID(), role: 'assistant',
        content: 'I need your **Gemini API key** to think. Tap the ⚙️ icon (top right) to add one.\n\n[Get a free key](https://aistudio.google.com/app/apikey)',
        error: 'no-key', ts: Date.now(),
      }
      setMessages((p) => [...p, err])
      return
    }

    setBusy(true)
    setSteps([])
    setTools([])
    const controller = new AbortController()
    abortRef.current = controller

    const placeholderId = crypto.randomUUID()
    const placeholder: AgentMessage = {
      id: placeholderId, role: 'assistant',
      content: '', tools: [], steps: ['Thinking…'], ts: Date.now(),
    }
    setMessages((p) => [...p, placeholder])

    try {
      const finalMsg = await sendToAgent(
        msg, key,
        [...messages.filter((m) => !m.error), userMsg],
        (step) => {
          setSteps((prev) => [...prev, step])
          setMessages((p) => p.map((m) => m.id === placeholderId ? { ...m, steps: [...(m.steps ?? []), step] } : m))
        },
        (tool) => {
          setTools((prev) => [...prev, tool])
          setMessages((p) => p.map((m) => m.id === placeholderId ? { ...m, tools: [...(m.tools ?? []), tool] } : m))
        },
        controller.signal,
      )
      finalMsg.steps = steps
      finalMsg.tools = tools
      setMessages((p) => p.map((m) => m.id === placeholderId ? { ...m, content: finalMsg.content, steps: finalMsg.steps, tools: finalMsg.tools } : m))
    } catch (e: any) {
      const errMsg: AgentMessage = {
        id: placeholderId, role: 'assistant',
        content: `⚠️ **${e.message ?? String(e)}**\n\nTap ⚙️ to check your API key, or just try again.`,
        error: 'api', ts: Date.now(),
      }
      setMessages((p) => p.map((m) => m.id === placeholderId ? errMsg : m))
    } finally {
      setBusy(false)
      abortRef.current = null
      setSteps([])
      setTools([])
    }
  }

  const clearChat = () => {
    setMessages([])
    localStorage.removeItem(LS_CONV)
  }

  const hasMessages = messages.length > 0
  const lastIsPlaceholder = busy && messages.length > 0

  return (
    <div className="flex flex-col h-full max-w-lg mx-auto relative" style={{ height: '100dvh' }}>

      {/* Header */}
      <header className="glass-strong rounded-b-2xl flex items-center gap-2 px-4 py-3 shrink-0 z-10">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: 'linear-gradient(135deg, var(--acc-1), var(--acc-2))' }}>
          <Bot size={18} className="text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-bold tracking-wide text-shimmer leading-none">SAGENTIC</div>
          <div className="text-[11px] text-[var(--muted)] leading-none mt-0.5">your agent · always on</div>
        </div>
        <button onClick={() => setShowSettings(true)}
          className="w-9 h-9 rounded-xl glass flex items-center justify-center active:scale-90 transition"
          aria-label="Settings">
          <Settings size={17} className="text-[var(--muted)]" />
        </button>
      </header>

      {/* Messages */}
      <main className="flex-1 overflow-y-auto px-3 py-4 space-y-4" style={{ overscrollBehavior: 'contain' }}>
        {!hasMessages && (
          <div className="flex flex-col items-center justify-center h-full gap-5 px-6 text-center">
            <div className="w-20 h-20 rounded-3xl glass-strong flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, var(--acc-1), var(--acc-3))', opacity: 0.9 }}>
              <Sparkles size={36} className="text-white" />
            </div>
            <div>
              <div className="text-lg font-bold text-shimmer">Hey, I'm Sagentic ✦</div>
              <div className="text-sm text-[var(--muted)] mt-1">I think, plan, write code & run it — all on your phone.</div>
            </div>
            <div className="w-full space-y-2">
              {[
                'Write a Python function to sort a list',
                'Build a small web calculator in HTML',
                'What\'s 2^100 in standard form?',
              ].map((s) => (
                <button key={s} onClick={() => handleSend(s)}
                  className="w-full glass rounded-xl px-4 py-3 text-left text-sm text-[var(--ink)]
                    active:scale-[0.97] transition hover:border-[var(--acc-2)] hover:bg-[var(--glass-strong)]">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <MessageBubble key={m.id} msg={m} isPending={m.id === messages[messages.length - 1]?.id && busy} />
        ))}
        <div ref={bottomRef} />
      </main>

      {/* Input bar */}
      <footer className="shrink-0 px-3 pb-3 pt-1" style={{ paddingBottom: 'env(safe-area-inset-bottom, 12px)' }}>
        <div className="glass rounded-2xl flex items-end gap-2 px-3 py-2.5">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder="Ask me anything…"
            className="flex-1 bg-transparent outline-none text-sm text-[var(--ink)] placeholder:text-[var(--muted)]"
            style={{ minHeight: 22 }}
            disabled={busy}
          />
          {busy
            ? (
              <button onClick={() => abortRef.current?.abort()}
                className="w-9 h-9 rounded-xl glass-strong flex items-center justify-center shrink-0 active:scale-90 transition"
                aria-label="Stop">
                <Square size={16} className="text-[var(--err)]" />
              </button>
            )
            : (
              <button onClick={() => handleSend()}
                disabled={!input.trim()}
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 active:scale-90 transition disabled:opacity-30"
                style={{ background: 'linear-gradient(135deg, var(--acc-1), var(--acc-2))' }}
                aria-label="Send">
                <Send size={16} className="text-white" />
              </button>
            )}
        </div>
        <div className="flex items-center justify-between mt-2 px-1">
          <span className="text-[11px] text-[var(--muted)]/60">Sagentic · v1 · made by Mr Frank</span>
          {hasMessages && (
            <button onClick={clearChat} className="text-[11px] text-[var(--muted)]/60 flex items-center gap-1 active:opacity-60">
              <Trash size={12} /> clear
            </button>
          )}
        </div>
      </footer>

      {showSettings && (
        <SettingsModal
          keys={apiKeys}
          onSave={(k) => { setApiKeys(k); localStorage.setItem(LS_KEY, k) }}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  )
}
