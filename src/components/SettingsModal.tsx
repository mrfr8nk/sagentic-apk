import { useState } from 'react'
import { X, KeyRound, ExternalLink, Check } from 'lucide-react'

export function SettingsModal({
  keys, onSave, onClose,
}: {
  keys: string
  onSave: (k: string) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(keys)
  const [saved, setSaved] = useState(false)

  const save = () => {
    onSave(draft)
    setSaved(true)
    setTimeout(onClose, 500)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      onClick={onClose}
      style={{ background: 'rgba(2,4,18,0.7)', backdropFilter: 'blur(6px)' }}>
      <div onClick={(e) => e.stopPropagation()}
        className="glass-strong w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4"
        style={{ maxHeight: '85dvh', overflowY: 'auto' }}>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, var(--acc-1), var(--acc-2))' }}>
              <KeyRound size={15} className="text-white" />
            </div>
            <div>
              <div className="text-sm font-bold">API Settings</div>
              <div className="text-[11px] text-[var(--muted)]">Stored only on your phone</div>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg glass flex items-center justify-center active:scale-90">
            <X size={15} className="text-[var(--muted)]" />
          </button>
        </div>

        <div>
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            Gemini API key
          </label>
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="AIza…"
            className="mt-1.5 w-full glass rounded-xl px-3.5 py-3 text-sm font-mono outline-none
              placeholder:text-[var(--muted)]/50 focus:border-[var(--acc-2)]"
            autoComplete="off"
            spellCheck={false}
          />
          <div className="text-[11px] text-[var(--muted)]/70 mt-1.5 leading-relaxed">
            Free tier: 150 requests/min, 1,500/day on <span className="font-mono">gemini-3.8-flash</span>.
            Nothing leaves your phone except the chat to Google.
          </div>
        </div>

        <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer"
          className="flex items-center justify-center gap-2 glass rounded-xl px-4 py-3 text-sm
            active:scale-[0.98] transition w-full">
          <ExternalLink size={14} className="text-[var(--acc-2)]" />
          Get a free key at aistudio.google.com
        </a>

        <button onClick={save}
          className="w-full rounded-xl py-3.5 text-sm font-bold text-white active:scale-[0.98] transition"
          style={{ background: 'linear-gradient(135deg, var(--acc-1), var(--acc-2))' }}>
          {saved
            ? <span className="flex items-center justify-center gap-2"><Check size={15} /> Saved</span>
            : 'Save key'}
        </button>
      </div>
    </div>
  )
}
