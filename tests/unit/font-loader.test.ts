import { createRequire } from 'node:module'
import { afterEach, expect, it, vi } from 'vitest'
import type { FontLoader } from 'next/font'

// Exercise the installed Next loader. Only the network boundary is stubbed.
const load = createRequire(import.meta.url)
const google = 'next/dist/compiled/@next/font/dist/google'
const loader: FontLoader = load(`${google}/loader`).default
const network: typeof import('next/dist/compiled/@next/font/dist/google/fetch-resource') =
  load(`${google}/fetch-resource`)

afterEach(() => vi.restoreAllMocks())

function renderFont(path: string, header: string, weight: string) {
  const url = `https://fonts.gstatic.com/${path}`
  const bytes = Buffer.from(header)
  const css = `/* latin */\n@font-face {\n  src: url(${url});\n}`
  vi.spyOn(network, 'fetchResource').mockImplementation(async src =>
    src === url ? bytes : Buffer.from(css),
  )
  return loader({
    functionName: 'Roboto',
    variableName: 'roboto',
    data: [{ weight, subsets: ['latin'] }],
    emitFontFile(content, ext, preload) {
      expect(content).toEqual(bytes)
      expect(preload).toBe(true)
      return `/_next/static/media/font.${ext}`
    },
    resolve: src => src,
    isDev: false,
    isServer: true,
    loaderContext: {},
  })
}

it.each([
  ['font.woff2', 'wOF2', '100', 'woff2'],
  ['font.woff2?v=1', 'wOF2', '300', 'woff2'],
  ['l/font?kit=sample', 'wOF2', '400', 'woff2'],
  ['l/font?kit=legacy', 'wOFF', '500', 'woff'],
])('self-hosts Google Fonts from %s', async (path, header, weight, extension) => {
  const { css } = await renderFont(path, header, weight)
  expect(css).toContain(`url(/_next/static/media/font.${extension})`)
  expect(css).not.toContain('fonts.gstatic.com')
})

it('rejects unrecognised extensionless responses', async () => {
  await expect(renderFont('l/font?kit=error', '<html>', '700')).rejects.toThrow(/font format/i)
})
