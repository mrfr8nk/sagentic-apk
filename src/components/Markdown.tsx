import { useMemo, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { Copy, Check } from 'lucide-react'
import { useState, useCallback } from 'react'

// tiny, dependency-free markdown renderer (headings, bold, italic, inline code,
// fenced code blocks, lists, links, paragraphs)

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false)
  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch { /* clipboard blocked (offline) */ }
  }, [code])

  return (
    <div className="code-card rounded-xl overflow-hidden my-2">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/10">
        <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">{lang || 'code'}</span>
        <button onClick={copy} className="flex items-center gap-1 text-[10px] text-[var(--muted)] active:opacity-60">
          {copied ? <Check size={11} className="text-[var(--ok)]" /> : <Copy size={11} />}
          {copied ? 'copied' : 'copy'}
        </button>
      </div>
      <pre className="px-3 py-2.5 text-[12px] font-mono leading-relaxed whitespace-pre-wrap break-words overflow-x-auto text-[#d6e2ff]">
        {code}
      </pre>
    </div>
  )
}

function inline(text: string, key: number) {
  // bold / italic / inline code / links
  const parts: ReactNode[] = []
  const re = /(\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`|\[([^\]]+)\]\((https?:[^)]+)\))/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index))
    if (m[2]) parts.push(<strong key={key + m.index} className="font-semibold text-white">{m[2]}</strong>)
    else if (m[3]) parts.push(<em key={key + m.index}>{m[3]}</em>)
    else if (m[4]) parts.push(<code key={key + m.index} className="px-1.5 py-0.5 rounded-md bg-black/40 border border-white/15 font-mono text-[11px] text-[var(--acc-2)]">{m[4]}</code>)
    else if (m[5] && m[6]) parts.push(
      <a key={key + m.index} href={m[6]} target="_blank" rel="noreferrer"
        className="text-[var(--acc-2)] underline underline-offset-2 break-all">{m[5]}</a>)
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts
}

export function Markdown({ content, className }: { content: string; className?: string }) {
  const nodes = useMemo(() => {
    if (!content.trim()) return null
    const lines = content.split('\n')
    const out: ReactNode[] = []
    let i = 0
    let key = 0
    while (i < lines.length) {
      const line = lines[i]
      // fenced code
      const fence = line.match(/^```(\w*)\s*$/)
      if (fence) {
        const lang = fence[1]
        const buf: string[] = []
        i++
        while (i < lines.length && !lines[i].startsWith('```')) { buf.push(lines[i]); i++ }
        i++ // skip closing fence
        out.push(<CodeBlock key={key++} lang={lang} code={buf.join('\n')} />)
        continue
      }
      // headings
      const h = line.match(/^(#{1,4})\s+(.*)$/)
      if (h) {
        const lvl = h[1].length
        out.push(
          <div key={key++} className={cn('font-bold mb-1.5 mt-2', lvl === 1 ? 'text-base' : lvl === 2 ? 'text-sm' : 'text-[13px]')}>
            {inline(h[2], key)}
          </div>)
        i++; continue
      }
      // list
      if (/^\s*[-*]\s+/.test(line)) {
        const items: string[] = []
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*[-*]\s+/, ''))
          i++
        }
        out.push(
          <ul key={key++} className="space-y-1 my-1.5 pl-4">
            {items.map((it, j) => (
              <li key={j} className="text-[13px] leading-relaxed flex gap-1.5">
                <span className="text-[var(--acc-2)] shrink-0">•</span>
                <span>{inline(it, key + j)}</span>
              </li>
            ))}
          </ul>)
        continue
      }
      // blank
      if (!line.trim()) { i++; continue }
      // paragraph — merge consecutive plain lines
      const para: string[] = [line]
      i++
      while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|\s*[-*]\s+)/.test(lines[i])) {
        para.push(lines[i]); i++
      }
      out.push(
        <p key={key++} className="text-[13px] leading-relaxed my-1">{inline(para.join(' '), key)}</p>)
    }
    return out
  }, [content])

  if (!nodes) return null
  return <div className={cn('text-[var(--ink)]/90', className)}>{nodes}</div>
}
