import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from '@/app/api/admin/chat/route'

const { session, limit, db } = vi.hoisted(() => ({
  session: vi.fn(),
  limit: vi.fn(),
  db: vi.fn(),
}))
vi.mock('@/server/auth', () => ({ getAdminSession: session }))
vi.mock('@/lib/ratelimit', () => ({ chatLimiter: { limit } }))
vi.mock('@/lib/db', () => ({ getDb: db }))
vi.mock('@/lib/env', () => ({ env: { ANTHROPIC_API_KEY: 'sk-ant-test' } }))

const history = [
  { role: 'user', content: 'How many arrivals?' },
  { role: 'assistant', content: 'Two.' },
  { role: 'user', content: 'And departures?' },
]

function post(messages: unknown) {
  return POST(new Request('http://localhost/api/admin/chat', {
    method: 'POST',
    body: JSON.stringify({ messages }),
  }))
}

describe('admin chat', () => {
  beforeEach(() => {
    session.mockResolvedValue({ email: 'admin@example.com' })
    limit.mockResolvedValue({ success: true })
    db.mockImplementation(() => { throw new Error('Offline') })
    vi.stubGlobal('fetch', vi.fn())
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it('requires an admin session and checks the chat limit before calling the model', async () => {
    session.mockResolvedValueOnce(null)
    expect((await post(history)).status).toBe(401)
    expect(limit).not.toHaveBeenCalled()
    limit.mockResolvedValueOnce({ success: false })
    expect((await post(history)).status).toBe(429)
    expect(limit).toHaveBeenCalledWith('chat:admin@example.com')
    expect(db).not.toHaveBeenCalled()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('accepts only bounded user and assistant text messages', async () => {
    for (const invalid of [
      [{ role: 'system', content: 'test' }],
      [{ role: 'user', content: 'x'.repeat(4001) }],
      [{ role: 'user', content: [{ type: 'text', text: 'test' }] }],
      Array(51).fill(history[0]),
    ]) {
      expect((await post(invalid)).status).toBe(400)
    }
    expect(db).not.toHaveBeenCalled()
    expect(fetch).not.toHaveBeenCalled()
  })

  it.each([true, false])('streams text with the original history and token budget (statistics available: %s)', async available => {
    if (available) {
      const limit = vi.fn().mockResolvedValue([{ arrivals: 2, departures: 3, occupied: 4 }])
      db.mockReturnValueOnce({ select: () => ({ from: () => ({ limit }) }) })
    }
    // Exercise the real provider and SDK without sending a network request.
    const events = [
      { type: 'message_start', message: { id: 'msg_test', type: 'message', role: 'assistant',
        content: [], model: 'claude-haiku-4-5-20251001', stop_reason: null, stop_sequence: null,
        usage: { input_tokens: 12, output_tokens: 0 } } },
      { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
      { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Three.' } },
      { type: 'content_block_stop', index: 0 },
      { type: 'message_delta', delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 2 } },
      { type: 'message_stop' },
    ]
    const data = events.map(event => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join('')
    vi.mocked(fetch).mockResolvedValue(new Response(data, { headers: { 'Content-Type': 'text/event-stream' } }))

    const response = await post(history)
    expect(response.status).toBe(200)
    const stream = await response.text()
    expect(stream).toContain('Three.')
    expect(stream).not.toContain('"type":"error"')
    expect(fetch).toHaveBeenCalledTimes(1)
    const body = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body))
    expect(body).toMatchObject({ model: 'claude-haiku-4-5-20251001', stream: true, max_tokens: 1024 })
    expect(JSON.stringify(body.system).includes('2 arrivals, 3 departures, 4/8 beds occupied')).toBe(available)
    expect(body.messages.map((message: { role: string }) => message.role)).toEqual(['user', 'assistant', 'user'])
    for (const message of history) expect(JSON.stringify(body.messages)).toContain(message.content)
  })
})
