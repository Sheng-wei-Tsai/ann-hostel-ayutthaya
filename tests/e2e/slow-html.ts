// HTTPS proxy that delivers HTML in small, delayed pieces and everything else at
// full speed: what a phone on a slow connection sees once the scripts are cached.

import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer, request } from 'node:https'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export async function startSlowHtmlProxy(target: string) {
  const dir = mkdtempSync(join(tmpdir(), 'hostel-slow-'))
  const key = join(dir, 'key.pem')
  const cert = join(dir, 'cert.pem')
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes',
    '-keyout', key, '-out', cert, '-days', '1', '-subj', '/CN=localhost'], { stdio: 'pipe' })
  const tls = { key: readFileSync(key), cert: readFileSync(cert) }
  rmSync(dir, { recursive: true })

  const server = createServer(tls, (req, res) => {
    const upstream = request(new URL(req.url!, target), {
      method: req.method,
      headers: { ...req.headers, 'accept-encoding': 'identity' },
      rejectUnauthorized: false, // the E2E server's certificate is self-signed
    }, async (up) => {
      const { 'content-length': _length, 'transfer-encoding': _encoding, ...headers } = up.headers
      res.writeHead(up.statusCode!, headers)
      if (!up.headers['content-type']?.startsWith('text/html')) return void up.pipe(res)

      const parts: Buffer[] = []
      for await (const part of up) parts.push(part as Buffer)
      // Each inline script carries one piece of the React payload.
      for (const piece of Buffer.concat(parts).toString('utf8').split(/(?<=<\/script>)/)) {
        res.write(piece)
        await new Promise(resolve => setTimeout(resolve, 25))
      }
      res.end()
    })
    upstream.on('error', () => res.destroy())
    res.on('close', () => upstream.destroy())
    req.pipe(upstream)
  })
  await new Promise<void>(resolve => server.listen(0, 'localhost', resolve))

  return {
    url: `https://localhost:${(server.address() as AddressInfo).port}`,
    close: () => { server.closeAllConnections(); server.close() },
  }
}
