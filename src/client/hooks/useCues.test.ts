import { renderHook } from '@testing-library/react'
import { useCues } from './useCues'

function setup(blackoutId: string | null, clueIds: string[]) {
  const play = vi.fn()
  const { rerender } = renderHook(([blackout, clues]: [string | null, string[]]) => useCues(blackout, clues, play), {
    initialProps: [blackoutId, clueIds] as [string | null, string[]],
  })
  return { play, update: (blackout: string | null, clues: string[]) => rerender([blackout, clues]) }
}

describe('useCues', () => {
  it('entrando non suona nulla, nemmeno per ciò che c’è già', () => {
    expect(setup('b1', ['c1']).play).not.toHaveBeenCalled()
  })

  it('rintocco all’arrivo di un indizio, non quando sparisce o si ripete', () => {
    const { play, update } = setup(null, ['c1'])
    update(null, ['c2', 'c1'])
    expect(play).toHaveBeenCalledExactlyOnceWith('clue')
    update(null, ['c2', 'c1'])
    update(null, ['c1'])
    expect(play).toHaveBeenCalledOnce()
  })

  it('tuono a ogni nuovo buio', () => {
    const { play, update } = setup(null, [])
    update('b1', [])
    update('b1', [])
    update(null, [])
    update('b2', [])
    expect(play.mock.calls).toEqual([['thunder'], ['thunder']])
  })

  it('un indizio arrivato al buio si annuncia solo quando torna la luce', () => {
    const { play, update } = setup(null, [])
    update('b1', [])
    update('b1', ['c1'])
    expect(play.mock.calls).toEqual([['thunder']])
    update(null, ['c1'])
    expect(play.mock.calls).toEqual([['thunder'], ['clue']])
  })
})
