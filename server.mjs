// WAJD Orbit · MIT License
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { compareShifts } from './src/engine.mjs'

export function createLab() {
  const page = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
    .replace('<html lang="en">', '<html lang="en" data-runtime="node">')
    .replace("connect-src 'none'", "connect-src 'self'")
  const policy = page.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/)[1]
  const results = JSON.stringify(compareShifts())
  return createServer({ maxHeaderSize: 8192, requestTimeout: 10000, headersTimeout: 5000 }, (req, res) => {
    const host = '127.0.0.1:' + req.socket.localPort
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('Content-Security-Policy', policy + ";frame-ancestors 'none'")
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), usb=()')
    function reject(status) {
      res.writeHead(status, { Connection: 'close' })
      res.end()
    }
    if (
      req.headers.host !== host ||
      (req.headers.origin && req.headers.origin !== 'http://' + host) ||
      req.headers['sec-fetch-site'] === 'cross-site'
    )
      return reject(403)
    if (
      !['HEAD', 'GET'].includes(req.method) ||
      req.headers['transfer-encoding'] ||
      Number(req.headers['content-length'] || 0) !== 0
    )
      return reject(405)
    const api = req.url === '/api/shifts'
    if (!api && req.url !== '/') return reject(404)
    res.setHeader('Content-Type', api ? 'application/json' : 'text/html; charset=utf-8')
    res.end(api ? results : page)
  })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const app = createLab()
  app.listen(4381, '127.0.0.1', () => console.log('WAJD Orbit http://127.0.0.1:4381/'))
}
