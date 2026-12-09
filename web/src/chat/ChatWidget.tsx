import { useEffect, useRef, useState } from 'react'
import Logo from '../ui/Logo'
import { telegramHref } from '../data/site'
import { CHAT_ENDPOINT, CHAT_KEY, CHAT_MAX_CHARS, CHAT_MAX_PER_SESSION, CHAT_MODEL, CHAT_READY } from './config'
import { CHAT_PROMPT } from './prompt'

// A small floating assistant for the site: sticker-style launcher button plus a
// lightweight RTL panel. Talks straight to the self-hosted FreeLLMAPI server
// (see ./config.ts); when the key is missing or the server is unreachable it
// degrades into a friendly signpost to Telegram instead of a broken widget.

type Msg = { role: 'user' | 'assistant'; content: string }

const CHIPS = ['قیمت ساخت سایت چقدر می‌شه؟', 'سایتم چقدر طول می‌کشه؟', 'چه خدماتی انجام می‌دی؟', 'ربات تلگرام هم می‌سازی؟']
const OVER_BUDGET = 'برای این جلسه کافی است 🙂 هرقدر که می‌خواهید در تلگرام ادامه می‌دهیم.'

export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [streaming, setStreaming] = useState('')
  const [failed, setFailed] = useState(false)
  const sent = useRef(0)
  const abort = useRef<AbortController | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)

  const overBudget = sent.current >= CHAT_MAX_PER_SESSION

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // Stop the request if the component unmounts mid-stream.
  useEffect(() => () => abort.current?.abort(), [])

  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [msgs, streaming, open])

  useEffect(() => {
    if (open) field.current?.focus()
  }, [open])

  async function ask(text: string) {
    const clean = text.trim().slice(0, CHAT_MAX_CHARS)
    if (!clean || busy) return
    setFailed(false)
    sent.current += 1
    const history = [...msgs, { role: 'user', content: clean } as Msg]
    setMsgs(history)
    setInput('')

    if (!CHAT_READY || sent.current > CHAT_MAX_PER_SESSION) {
      setMsgs([...history, { role: 'assistant', content: CHAT_READY ? OVER_BUDGET : telegramFallback() }])
      return
    }

    setBusy(true)
    setStreaming('')
    const controller = new AbortController()
    abort.current = controller
    try {
      const res = await fetch(CHAT_ENDPOINT, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${CHAT_KEY}`,
          // Steer the router toward snappy models and let identical questions
          // from different visitors share one cached answer (zero quota).
          'X-FreeLLM-Task-Type': 'chat',
          'X-FreeLLM-Cache': 'on',
        },
        body: JSON.stringify({
          model: CHAT_MODEL,
          stream: true,
          temperature: 0.7,
          max_tokens: 700,
          messages: [{ role: 'system', content: CHAT_PROMPT }, ...history.slice(-10)],
        }),
      })
      if (!res.ok || !res.body) throw new Error(`status ${res.status}`)

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buf = ''
      let full = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })
        const lines = buf.split('\n')
        buf = lines.pop() ?? ''
        for (const line of lines) {
          const data = line.trim()
          if (!data.startsWith('data:')) continue
          const payload = data.slice(5).trim()
          if (!payload || payload === '[DONE]') continue
          try {
            const chunk = JSON.parse(payload)
            const delta: unknown = chunk.choices?.[0]?.delta?.content
            if (typeof delta === 'string' && delta) {
              full += delta
              setStreaming(full)
            }
          } catch {
            // A JSON line split across network chunks: the remainder arrives later.
          }
        }
      }
      if (!full.trim()) throw new Error('empty reply')
      setMsgs((m) => [...m, { role: 'assistant', content: full }])
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setFailed(true)
    } finally {
      setStreaming('')
      setBusy(false)
      abort.current = null
    }
  }

  // The last turn failed: put the question back in the box instead of losing it.
  const retry = () => {
    const last = msgs[msgs.length - 1]
    if (!last || last.role !== 'user') return
    setMsgs((m) => m.slice(0, -1))
    sent.current = Math.max(0, sent.current - 1)
    setFailed(false)
    setInput(last.content)
    field.current?.focus()
  }

  const reset = () => {
    abort.current?.abort()
    setMsgs([])
    setStreaming('')
    setFailed(false)
    setBusy(false)
    sent.current = 0
  }

  const send = (event: React.FormEvent) => {
    event.preventDefault()
    ask(input)
  }

  return (
    <>
      <button
        type="button"
        className={`chat-fab${open ? ' is-open' : ''}`}
        aria-label="گفتگو با دستیار هوشمند"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
          {open ? <path d="M18 6 6 18M6 6l12 12" /> : <path d="M21 12a8.4 8.4 0 0 1-8.5 8.5 8.9 8.9 0 0 1-3.9-.9L3 21l1.4-5.1a8.9 8.9 0 0 1-.9-3.9A8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 9Z" />}
        </svg>
      </button>

      {open && (
        <div className="chat-panel" role="dialog" aria-label="گفتگو با دستیار امیر">
          <header className="chat-head">
            <Logo size={30} />
            <div className="chat-title">
              <b>دستیار امیر</b>
              <span>{CHAT_READY ? 'آنلاین · هوش مصنوعی' : 'در حال راه‌اندازی'}</span>
            </div>
            {msgs.length > 0 && (
              <button type="button" className="chat-ico" aria-label="شروع گفتگوی جدید" title="شروع دوباره" onClick={reset}>
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7M3 3v6h6" /></svg>
              </button>
            )}
            <button type="button" className="chat-ico" aria-label="بستن" onClick={() => setOpen(false)}>
              <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
          </header>

          <div className="chat-body" ref={scroller} aria-live="polite">
            {msgs.length === 0 && !streaming && (
              <div className="chat-intro">
                <p>سلام! درباره‌ی خدمات، زمان تحویل یا نمونه‌کارها بپرسید؛ هر چیز دقیق‌تر را در تلگرام ادامه می‌دهیم.</p>
                <div className="chat-chips">
                  {CHIPS.map((chip) => (
                    <button key={chip} type="button" onClick={() => ask(chip)}>{chip}</button>
                  ))}
                </div>
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={`chat-msg ${m.role === 'user' ? 'me' : 'ai'}`}>{m.content}</div>
            ))}
            {streaming && <div className="chat-msg ai">{streaming}</div>}
            {busy && !streaming && (
              <div className="chat-msg ai chat-typing" aria-label="در حال نوشتن"><span /><span /><span /></div>
            )}
            {failed && (
              <div className="chat-note">
                ارتباط با دستیار برقرار نشد.
                <a href={telegramHref} target="_blank" rel="noreferrer">در تلگرام پیام بدهید</a>
                <button type="button" onClick={retry}>تلاش دوباره</button>
              </div>
            )}
          </div>

          <form className="chat-input" onSubmit={send}>
            <textarea
              ref={field}
              rows={1}
              dir="rtl"
              value={input}
              maxLength={CHAT_MAX_CHARS}
              placeholder={overBudget ? 'برای ادامه، در تلگرام نوشته‌ایم…' : 'سؤالتان را بنویسید…'}
              aria-label="پیام شما"
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  ask(input)
                }
              }}
            />
            <button type="submit" className="chat-send" aria-label="ارسال" disabled={busy || !input.trim()}>
              <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 3 10.5l7 2.5 2.5 7L21 3ZM10 13l4-4" /></svg>
            </button>
          </form>

          <footer className="chat-foot">
            پاسخ‌ها با هوش مصنوعی تولید می‌شود؛ برای قیمت و زمان دقیق <a href={telegramHref} target="_blank" rel="noreferrer">در تلگرام</a> بپرسید.
          </footer>
        </div>
      )}
    </>
  )
}

function telegramFallback() {
  return 'دستیار هنوز آماده نیست؛ فعلاً در تلگرام در خدمت شما هستم.'
}
