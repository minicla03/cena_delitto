import { readFileSync } from 'node:fs'

const css = readFileSync('src/client/design/tokens.css', 'utf8')

function luminance(name: string): number {
  const hex = new RegExp(`--${name}:\\s*#([0-9a-f]{6})`).exec(css)?.[1]
  if (!hex) throw new Error(`colore mancante: ${name}`)
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

describe('contrasto dei colori', () => {
  it.each([
    ['ivory', 'night'],
    ['mist', 'night'],
    ['mist', 'night-raised'],
    ['brass', 'night'],
    ['brass', 'night-raised'],
    ['ink', 'ivory'],
    ['umber', 'ivory'],
    ['ink', 'ivory-shade'],
    ['umber', 'ivory-shade'],
    ['ink', 'brass'],
    ['ivory', 'velvet-light'],
    ['flame', 'velvet'],
    ['ivory', 'wax'],
    ['ivory', 'wax-deep'],
  ])('%s su %s è leggibile', (a, b) => {
    const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m) as [number, number]
    expect((x + 0.05) / (y + 0.05)).toBeGreaterThanOrEqual(4.5)
  })
})
