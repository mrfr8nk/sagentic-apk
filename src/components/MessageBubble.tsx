import { AgentMessage } from '../types'
import { Bot, User, Check, X, Play } from 'lucide-react'
import { Markdown } from './Markdown'

export function MessageBubble({ msg, isPending }: { msg: AgentMessage; isPending?: boolean }) {
  const isUser = msg.role === 'user'

  return (
    <div className={`msg-in flex ${isUser ? 'justify-end' : 'justify-start'} gap-2`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-1"
          style={{ background: 'linear-gradient(135deg, var(--acc-1), var(--acc-2))' }}>
          <Bot size={15} className="text-white" />
        </div>
      )}

      <div className={`max-w-[85%] ${isUser ? 'order-1' : ''}`}>
        {/* agent step tracker */}
        {msg.steps && msg.steps.length > 0 && !isUser && (
          <div className="glass rounded-lg px-3 py-2 mb-2 space-y-1">
            {msg.steps.map((s, i) => (
              <div key={i} className="flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
                {isPending && i === msg.steps!.length - 1 ? (
                  <span className="typing-dot" style={{ width: 5, height: 5 }} />
                ) : (
                  <Check size={11} className="text-[var(--ok)]" />
                )}
                {s}
              </div>
            ))}
          </div>
        )}

        {/* tool results */}
        {msg.tools && msg.tools.length > 0 && (
          <div className="space-y-2 mb-2">
            {msg.tools.map((t, i) => (
              <div key={i} className={`rounded-xl overflow-hidden border text-xs ${t.ok ? 'border-[var(--ok)]/30' : 'border-[var(--err)]/30'}`}>
                <div className="flex items-center gap-2 px-3 py-2"
                  style={{ background: t.ok ? 'rgba(61,220,132,0.08)' : 'rgba(255,93,122,0.08)' }}>
                  <Play size={12} style={{ color: t.ok ? 'var(--ok)' : 'var(--err)' }} />
                  <span className="font-mono text-[11px]" style={{ color: t.ok ? 'var(--ok)' : 'var(--err)' }}>
                    {t.name}
                  </span>
                  <span className="text-[10px] text-[var(--muted)] ml-auto">{t.args.slice(0, 40)}{t.args.length > 40 ? '…' : ''}</span>
                </div>
                {t.output && (
                  <pre className="code-card px-3 py-2 text-[11px] font-mono whitespace-pre-wrap break-all text-[var(--ink)]/85" style={{ maxHeight: 140, overflow: 'auto' }}>
                    {t.output}
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}

        <div className={`glass rounded-2xl px-4 py-3 ${isUser ? 'bubble-user !border-0' : ''} ${isPending && !msg.content ? 'min-h-8' : ''}`}>
          {isPending && !msg.content ? (
            <div className="flex gap-1.5 py-1">
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
            </div>
          ) : isUser ? (
            <div className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</div>
          ) : (
            <Markdown content={msg.content} />
          )}
        </div>
      </div>

      {isUser && (
        <div className="w-8 h-8 rounded-xl glass flex items-center justify-center shrink-0 mt-1">
          <User size={15} className="text-[var(--muted)]" />
        </div>
      )}
    </div>
  )
}
