import type { IncomingMessage, ServerResponse } from 'node:http'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { injectReload, reloadPath } from './reload.ts'
import { mimeTypes, readIfFile, safeResolve } from './static.ts'

export interface PreviewServer {
  readonly url: string
  readonly reload: () => void
  readonly close: () => Promise<void>
}

export interface PreviewServerOptions {
  readonly root: string
  readonly host: string
  readonly port: number
}

export async function startPreviewServer(options: PreviewServerOptions): Promise<PreviewServer> {
  const { root, host, port } = options
  const clients = new Set<ServerResponse>()

  const handle = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    // Built absolute: resolved against a base, `//foo` would parse as protocol-relative and throw
    const url = new URL(`http://${host}${request.url ?? '/'}`)

    if (url.pathname === reloadPath) {
      response.writeHead(200, {
        'Cache-Control': 'no-store',
        'Content-Type': 'text/event-stream',
        Connection: 'keep-alive',
      })
      response.write(': connected\n\n')
      clients.add(response)
      request.once('close', () => clients.delete(response))

      return
    }

    const target = safeResolve(root, url.pathname)
    if (target === null) {
      response.writeHead(403).end('Forbidden')

      return
    }

    let served = await readIfFile(target)

    // 404.html, the site itself, as hosts like GitHub Pages show for a path with no file. Only to a request whose Accept names text/html, as a page load's does, so a missing asset still 404s instead of returning HTML
    if (served === null && request.headers.accept?.includes('text/html') === true) {
      served = await readIfFile(join(root, '404.html'))
    }

    if (served === null) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found')

      return
    }

    const type = mimeTypes[extname(served.path).toLowerCase()] ?? 'application/octet-stream'
    const body = type.startsWith('text/html') ? injectReload(served.body) : served.body

    response.writeHead(200, {
      'Cache-Control': 'no-store',
      'Content-Length': body.byteLength,
      'Content-Type': type,
    })
    response.end(body)
  }

  const server = createServer((request, response) => {
    handle(request, response).catch((cause: unknown) => {
      const message = cause instanceof Error ? cause.message : String(cause)
      if (!response.headersSent) response.writeHead(500, { 'Content-Type': 'text/plain' })
      response.end(`Preview server error: ${message}`)
    })
  })

  await new Promise<void>((settle, fail) => {
    server.once('error', fail)
    server.listen(port, host, settle)
  })

  return {
    url: `http://${host}:${port}/`,

    reload: () => {
      for (const client of clients) client.write('event: reload\ndata: {}\n\n')
    },

    close: async () => {
      for (const client of clients) client.end()
      clients.clear()
      await new Promise<void>(settle => server.close(() => settle()))
    },
  }
}
