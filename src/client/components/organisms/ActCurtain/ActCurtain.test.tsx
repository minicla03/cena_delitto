import { act, fireEvent, render, screen } from '@testing-library/react'
import { ActCurtain } from './ActCurtain'

const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms))

function open(number = 2, title = 'Il buio') {
  const heard = { onCue: vi.fn(), onClosed: vi.fn(), onDone: vi.fn() }
  render(<ActCurtain number={number} title={title} {...heard} />)
  return heard
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('ActCurtain', () => {
  it('si chiude, annuncia l’atto e si riapre da solo', () => {
    const { onCue, onClosed, onDone } = open()
    expect(screen.getByText('Atto secondo')).toBeInTheDocument()
    expect(screen.getByText('Il buio')).toBeInTheDocument()
    expect(onCue.mock.calls).toEqual([['curtain']])
    pass(899)
    expect(onClosed).not.toHaveBeenCalled()
    pass(1)
    expect(onClosed).toHaveBeenCalledOnce()
    expect(onCue.mock.calls).toEqual([['curtain'], ['knocks']])
    pass(2600)
    expect(onCue.mock.calls).toEqual([['curtain'], ['knocks'], ['curtain']])
    expect(onDone).not.toHaveBeenCalled()
    pass(900)
    expect(onDone).toHaveBeenCalledOnce()
    expect(onClosed).toHaveBeenCalledOnce()
  })

  it('un tocco a sipario chiuso lo riapre subito, mentre si chiude no', () => {
    const { onDone } = open()
    fireEvent.click(screen.getByText('Il buio'))
    pass(900)
    expect(onDone).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('Il buio'))
    pass(900)
    expect(onDone).toHaveBeenCalledOnce()
  })

  it('un aggiornamento in arrivo non lo fa ricominciare', () => {
    const onDone = vi.fn()
    const curtain = () => <ActCurtain number={1} title="Il brindisi" onCue={() => undefined} onClosed={() => undefined} onDone={() => onDone()} />
    const { rerender } = render(curtain())
    for (let i = 0; i < 44; i++) {
      pass(100)
      rerender(curtain())
    }
    expect(onDone).toHaveBeenCalledOnce()
  })

  it.each([
    [1, 'Atto I: il brindisi', null],
    [1, '', 'Atto primo'],
    [12, 'La fuga', 'Atto 12'],
    [3, 'Attori in fuga', 'Atto terzo'],
  ])('atto %i «%s»: non ripete ciò che il titolo dice già', (number, title, ordinal) => {
    open(number, title)
    if (title) expect(screen.getByText(title)).toBeInTheDocument()
    expect(screen.queryByText(/^Atto (primo|terzo|\d+)$/)?.textContent ?? null).toBe(ordinal)
  })
})
