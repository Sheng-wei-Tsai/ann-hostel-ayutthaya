// Structured logger — outputs JSON in production, pretty-prints in dev.
// Prefixing log entries with ALERT_ triggers admin email alerts via Vercel Log Drain.

type LogLevel = 'debug' | 'info' | 'warn' | 'error'

interface LogEntry {
  level: LogLevel
  event: string
  [key: string]: unknown
}

function log(entry: LogEntry) {
  const payload = { ts: new Date().toISOString(), ...entry }
  if (process.env.NODE_ENV === 'production') {
    // JSON for log drain ingestion
    console.log(JSON.stringify(payload))
  } else {
    const { level, event, ...rest } = payload
    const prefix = { debug: '🔍', info: 'ℹ️', warn: '⚠️', error: '❌' }[level]
    console.log(`${prefix} [${event}]`, rest)
  }
}

export const logger = {
  debug: (event: string, data?: Record<string, unknown>) =>
    log({ level: 'debug', event, ...data }),
  info: (event: string, data?: Record<string, unknown>) =>
    log({ level: 'info', event, ...data }),
  warn: (event: string, data?: Record<string, unknown>) =>
    log({ level: 'warn', event, ...data }),
  error: (event: string, data?: Record<string, unknown>) =>
    log({ level: 'error', event, ...data }),
  // ALERT_ prefix triggers admin email alert via Vercel Log Drain hook
  alert: (event: string, data?: Record<string, unknown>) =>
    log({ level: 'error', event: `ALERT_${event}`, ...data }),
}
