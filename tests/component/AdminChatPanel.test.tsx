import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { AdminChatPanel } from '@/components/admin/AdminChatPanel'

// jsdom has no scrolling layout.
const originalScroll = HTMLElement.prototype.scrollIntoView
afterEach(() => {
  HTMLElement.prototype.scrollIntoView = originalScroll
  vi.unstubAllGlobals()
})

it('renders streamed replies and sends only role and content back to the chat route', async () => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
  const onClose = vi.fn()
  const chunks = [
    { type: 'start' },
    { type: 'text-start', id: '1' },
    { type: 'text-delta', id: '1', delta: 'Two ' },
    { type: 'text-delta', id: '1', delta: 'beds.' },
    { type: 'text-end', id: '1' },
    { type: 'finish' },
  ]
  const stream = chunks.map(chunk => `data: ${JSON.stringify(chunk)}\n\n`).join('') + 'data: [DONE]\n\n'
  const send = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(stream, { headers: { 'Content-Type': 'text/event-stream' } }))
    .mockResolvedValueOnce(new Response('Too many requests', { status: 429 }))
  vi.stubGlobal('fetch', send)
  render(<AdminChatPanel onClose={onClose} />)

  const input = screen.getByRole('textbox')
  const suggestion = 'How many beds are available this weekend?'
  fireEvent.click(screen.getByText(suggestion))
  expect(input).toHaveValue(suggestion)
  fireEvent.submit(input.closest('form')!)
  expect(await screen.findByText('Two beds.')).toBeInTheDocument()
  await waitFor(() => expect(input).toBeEnabled())
  expect(input).toHaveValue('')

  fireEvent.change(input, { target: { value: 'And tomorrow?' } })
  fireEvent.submit(input.closest('form')!)
  expect(await screen.findByText('Something went wrong. Please try again.')).toBeInTheDocument()
  expect(send).toHaveBeenCalledTimes(2)
  const [url, init] = send.mock.calls[1]!
  expect(url).toBe('/api/admin/chat')
  expect(JSON.parse(String(init?.body))).toEqual({ messages: [
    { role: 'user', content: suggestion },
    { role: 'assistant', content: 'Two beds.' },
    { role: 'user', content: 'And tomorrow?' },
  ] })
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  expect(onClose).toHaveBeenCalledOnce()
})
