// Keep production CSP/HSTS intact. WebKit upgrades even localhost's HTTP assets.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:https'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import next from 'next'

process.env.NODE_ENV = 'production'
const port = Number(process.env.DEV_PORT || 3000)
const app = next({ dev: false, hostname: 'localhost', port })
await app.prepare()

const dir = mkdtempSync(join(tmpdir(), 'hostel-e2e-'))
try {
  const key = join(dir, 'key.pem')
  const cert = join(dir, 'cert.pem')
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes',
    '-keyout', key, '-out', cert, '-days', '1', '-subj', '/CN=localhost'],
  { stdio: 'pipe' })
  createServer({ key: readFileSync(key), cert: readFileSync(cert) }, app.getRequestHandler())
    .listen(port, 'localhost')
} finally {
  rmSync(dir, { recursive: true })
}
