'use client'

// AI assistant panel for the admin — powered by Claude via Vercel AI SDK.
// Uses the /api/admin/chat streaming endpoint.

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport, isTextUIPart, type UIMessage } from 'ai'
import { Bot, Send, X, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface Props {
  onClose: () => void
}

function messageText(message: UIMessage) {
  return message.parts.filter(isTextUIPart).map(part => part.text).join('')
}

// Keep the API text-only. The server validates the role, message length and history size.
const transport = new DefaultChatTransport({
  api: '/api/admin/chat',
  prepareSendMessagesRequest: ({ messages }) => ({
    body: {
      messages: messages.map(message => ({ role: message.role, content: messageText(message) })),
    },
  }),
})

export function AdminChatPanel({ onClose }: Props) {
  const [input, setInput] = useState('')
  const { messages, sendMessage, status, error } = useChat({ transport })

  const busy = status === 'streaming' || status === 'submitted'
  const bottomRef = useRef<HTMLDivElement>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !input.trim()) return
    void sendMessage({ text: input })
    setInput('')
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <div className="flex flex-col h-full bg-cream rounded-xl border border-sand shadow-float overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-charcoal text-cream shrink-0">
        <div className="flex items-center gap-2">
          <Bot size={16} />
          <span className="font-body text-sm font-medium">UNIT 2 Assistant</span>
        </div>
        <button
          onClick={onClose}
          className="text-cream/60 hover:text-cream transition-colors"
          aria-label="Close"
        >
          <X size={16} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
        {messages.length === 0 && (
          <div className="text-center py-8">
            <Bot size={32} className="text-sand mx-auto mb-3" />
            <p className="text-sm font-body text-charcoal/40">
              Ask about reservations, availability, or anything about the hostel.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  className="text-xs font-body text-left px-3 py-2 rounded-lg bg-sand/30 hover:bg-sand/60 text-charcoal/60 transition-colors"
                  onClick={() => setInput(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={cn(
              'flex gap-2',
              m.role === 'user' ? 'justify-end' : 'justify-start',
            )}
          >
            {m.role === 'assistant' && (
              <div className="w-6 h-6 rounded-full bg-celadon/20 flex items-center justify-center shrink-0 mt-0.5">
                <Bot size={12} className="text-celadon" />
              </div>
            )}
            <div
              className={cn(
                'max-w-[80%] rounded-2xl px-3 py-2 text-sm font-body leading-relaxed',
                m.role === 'user'
                  ? 'bg-charcoal text-cream rounded-br-sm'
                  : 'bg-sand/30 text-charcoal rounded-bl-sm',
              )}
            >
              <p className="whitespace-pre-wrap">{messageText(m)}</p>
            </div>
          </div>
        ))}

        {busy && (
          <div className="flex gap-2 justify-start">
            <div className="w-6 h-6 rounded-full bg-celadon/20 flex items-center justify-center shrink-0">
              <Loader2 size={12} className="text-celadon animate-spin" />
            </div>
            <div className="bg-sand/30 rounded-2xl rounded-bl-sm px-3 py-2">
              <span className="text-sm font-body text-charcoal/40">Thinking…</span>
            </div>
          </div>
        )}

        {error && (
          <p className="text-xs font-body text-error text-center py-2">
            Something went wrong. Please try again.
          </p>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="flex gap-2 px-3 py-3 border-t border-sand shrink-0"
      >
        <input
          value={input}
          onChange={event => setInput(event.target.value)}
          placeholder="Ask anything…"
          className="flex-1 text-sm font-body bg-sand/20 rounded-xl px-3 py-2 outline-none focus:ring-1 focus:ring-brown/30 placeholder:text-charcoal/30"
          disabled={busy}
        />
        <Button type="submit" size="icon" disabled={busy || !input.trim()}>
          <Send size={14} />
        </Button>
      </form>
    </div>
  )
}

const SUGGESTIONS = [
  "How many beds are available this weekend?",
  "Show me today's arrivals and departures",
  "What is the cancellation policy?",
]
