import { renderHook } from '@testing-library/react'
import { act } from 'react'
import { useTicking } from './useTicking'

it('ticchetta una volta al secondo negli ultimi 10, poi tace; senza attività non suona', () => {
  vi.useFakeTimers()
  const play = vi.fn()
  const endsAt = Date.now() + 12_000
  renderHook(() => useTicking(endsAt, 0, play))
  act(() => vi.advanceTimersByTime(1500))
  expect(play).not.toHaveBeenCalled()
  for (let i = 0; i < 80; i++) act(() => vi.advanceTimersByTime(250))
  expect(play).toHaveBeenCalledTimes(10)
  const idle = vi.fn()
  renderHook(() => useTicking(null, 0, idle))
  expect(idle).not.toHaveBeenCalled()
  vi.useRealTimers()
})
