import { act, fireEvent, render, screen } from '@testing-library/react'
import { SuspectNotebook } from './SuspectNotebook'

const characters = [{ id: 'c', name: 'Cuoca', publicInfo: 'Sta ai fornelli', accusable: true, playerName: 'Bruno' }]

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('SuspectNotebook', () => {
  it('mostra personaggio, interprete e appunti salvati', () => {
    render(<SuspectNotebook characters={characters} notes={{ c: 'mente' }} onNote={vi.fn()} />)
    expect(screen.getByText('interpretato da Bruno')).toBeInTheDocument()
    expect(screen.getByLabelText('I tuoi appunti su Cuoca')).toHaveValue('mente')
  })

  it('salva 600 ms dopo l’ultima battuta', () => {
    const onNote = vi.fn()
    render(<SuspectNotebook characters={characters} notes={{}} onNote={onNote} />)
    const field = screen.getByLabelText('I tuoi appunti su Cuoca')
    fireEvent.change(field, { target: { value: 'm' } })
    act(() => vi.advanceTimersByTime(500))
    fireEvent.change(field, { target: { value: 'me' } })
    act(() => vi.advanceTimersByTime(599))
    expect(onNote).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1))
    expect(onNote).toHaveBeenCalledExactlyOnceWith('c', 'me')
  })

  it('salva subito all’uscita dal campo e quando si cambia sezione', async () => {
    const onNote = vi.fn()
    const { unmount } = render(<SuspectNotebook characters={characters} notes={{}} onNote={onNote} />)
    const field = screen.getByLabelText('I tuoi appunti su Cuoca')
    fireEvent.change(field, { target: { value: 'uno' } })
    fireEvent.blur(field)
    expect(onNote).toHaveBeenLastCalledWith('c', 'uno')
    fireEvent.change(field, { target: { value: 'due' } })
    unmount()
    await vi.advanceTimersByTimeAsync(0)
    expect(onNote).toHaveBeenLastCalledWith('c', 'due')
    expect(onNote).toHaveBeenCalledTimes(2)
  })
})
