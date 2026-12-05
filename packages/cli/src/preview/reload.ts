import { Buffer } from 'node:buffer'

export const reloadPath = '/__bbg/reload'

// Injected into HTML responses in memory only, never written to disk
const reloadSnippet = `<script>
(() => {
  const source = new EventSource(${JSON.stringify(reloadPath)})
  source.addEventListener('reload', () => location.reload())
})()
</script>
`

export function injectReload(html: Buffer): Buffer {
  const text = html.toString('utf8')
  const index = text.lastIndexOf('</body>')

  return Buffer.from(
    index === -1 ? text + reloadSnippet : text.slice(0, index) + reloadSnippet + text.slice(index),
    'utf8',
  )
}
