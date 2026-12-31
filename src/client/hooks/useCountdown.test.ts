import { act, renderHook } from '@testing-library/react'
import { useCountdown } from './useCountdown'

const SERVER = 1_000_000

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('useCountdown', () => {
  it('conta i secondi del server anche con l’orologio del telefono avanti di 5 minuti', () => {
    vi.setSystemTime(SERVER + 300_000)
    const { result } = renderHook(() => useCountdown(SERVER + 60_000, -300_000))
    expect(result.current).toBe(60)
    act(() => vi.advanceTimersByTime(1000))
    expect(result.current).toBe(59)
  })

  it('è giusto anche se compare molto dopo l’ultimo aggiornamento ricevuto', () => {
    vi.setSystemTime(SERVER)
    vi.advanceTimersByTime(20_000)
    const { result } = renderHook(() => useCountdown(SERVER + 60_000, 0))
    expect(result.current).toBe(40)
  })

  it('non scende sotto zero, e senza scadenza vale zero', () => {
    vi.setSystemTime(SERVER)
    const { result, rerender } = renderHook(({ endsAt }) => useCountdown(endsAt, 0), {
      initialProps: { endsAt: SERVER + 1000 as number | null },
    })
    act(() => vi.advanceTimersByTime(10_000))
    expect(result.current).toBe(0)
    rerender({ endsAt: null })
    expect(result.current).toBe(0)
  })
})
