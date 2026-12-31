import { render } from '@testing-library/react'
import { Candle } from './Candle'

const height = (fraction: number) => {
  const { container } = render(<Candle fraction={fraction} />)
  return Number(container.querySelector('[data-part="wax"]')?.getAttribute('height'))
}

describe('Candle', () => {
  it('a metà tempo è alta la metà', () => {
    expect(height(0.5)).toBeCloseTo(height(1) / 2)
  })

  it('resta nei limiti con valori fuori intervallo', () => {
    expect(height(7)).toBe(height(1))
    expect(height(-1)).toBe(0)
  })

  it('è decorativa: i secondi si leggono altrove', () => {
    const { container } = render(<Candle fraction={1} />)
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
})
