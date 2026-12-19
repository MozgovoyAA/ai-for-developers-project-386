import { serve } from '@hono/node-server'
import app from './app.js'

export function startServer(port: number) {
  return new Promise<{ port: number; close: () => Promise<void> }>((resolve, reject) => {
    const server = serve({ fetch: app.fetch, port }, (info) => {
      server.removeListener('error', reject)
      resolve({
        port: info.port,
        close: () =>
          new Promise((done, fail) => {
            server.close((error) => (error ? fail(error) : done()))
          }),
      })
    })
    server.once('error', reject)
  })
}
