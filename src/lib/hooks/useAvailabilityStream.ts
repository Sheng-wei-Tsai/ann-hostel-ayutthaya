'use client'

// SSE client hook — AGENT.md §Availability Broadcaster
// Never use setInterval to re-fetch availability. Use this hook only.

import { useEffect, useReducer, useRef, useCallback } from 'react'

export interface BedAvailability {
  bedId: number
  date: string
  status: 'available' | 'booked' | 'maintenance' | 'blackout'
}

export interface AvailabilityState {
  beds: BedAvailability[]
  connected: boolean
  lastUpdated: number | null
  error: string | null
}

type Action =
  | { type: 'connected' }
  | { type: 'update'; beds: BedAvailability[]; ts: number }
  | { type: 'reset'; beds: BedAvailability[]; ts: number }
  | { type: 'disconnected' }
  | { type: 'error'; message: string }

function reducer(state: AvailabilityState, action: Action): AvailabilityState {
  switch (action.type) {
    case 'connected':
      return { ...state, connected: true, error: null }
    case 'update':
      return { ...state, beds: mergeUpdate(state.beds, action.beds), lastUpdated: action.ts }
    case 'reset':
      return { ...state, beds: action.beds, lastUpdated: action.ts }
    case 'disconnected':
      return { ...state, connected: false }
    case 'error':
      return { ...state, connected: false, error: action.message }
    default:
      return state
  }
}

function mergeUpdate(existing: BedAvailability[], updates: BedAvailability[]): BedAvailability[] {
  const map = new Map(existing.map((b) => [`${b.bedId}:${b.date}`, b]))
  for (const u of updates) {
    map.set(`${u.bedId}:${u.date}`, u)
  }
  return Array.from(map.values())
}

const INITIAL: AvailabilityState = {
  beds: [],
  connected: false,
  lastUpdated: null,
  error: null,
}

interface UseAvailabilityStreamOptions {
  from: string  // YYYY-MM-DD
  to: string    // YYYY-MM-DD
  enabled?: boolean
}

export function useAvailabilityStream({ from, to, enabled = true }: UseAvailabilityStreamOptions) {
  const [state, dispatch] = useReducer(reducer, INITIAL)
  const esRef = useRef<EventSource | null>(null)
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const connect = useCallback(() => {
    if (!enabled || !from || !to) return

    const url = `/api/availability/stream?from=${from}&to=${to}`
    const es = new EventSource(url)
    esRef.current = es

    es.addEventListener('open', () => {
      dispatch({ type: 'connected' })
    })

    es.addEventListener('message', (evt) => {
      try {
        const payload = JSON.parse(evt.data as string) as {
          type: string
          beds?: BedAvailability[]
          ts?: number
        }

        if (payload.type === 'availability_update' && payload.beds) {
          dispatch({ type: 'update', beds: payload.beds, ts: payload.ts ?? Date.now() })
        } else if (payload.type === 'availability_reset' && payload.beds) {
          dispatch({ type: 'reset', beds: payload.beds, ts: payload.ts ?? Date.now() })
        } else if (payload.type === 'snapshot_error') {
          // Server could not load availability — stop the loading state and
          // let the UI show an error instead of spinning forever.
          dispatch({ type: 'error', message: 'snapshot_failed' })
        } else if (payload.type === 'reconnect') {
          // Server asked us to reconnect (e.g. after cold start)
          es.close()
          reconnectTimerRef.current = setTimeout(connect, 1000)
        }
        // 'connected' ping — no action needed
      } catch {
        // malformed frame — ignore
      }
    })

    es.addEventListener('error', () => {
      dispatch({ type: 'disconnected' })
      es.close()
      // EventSource will auto-reconnect; clear our ref so GC can collect old instance
      esRef.current = null
    })
  }, [from, to, enabled])

  useEffect(() => {
    connect()
    return () => {
      esRef.current?.close()
      esRef.current = null
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current)
    }
  }, [connect])

  return state
}
