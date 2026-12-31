import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { FREE_PAGE } from '../../../../shared/notebook'
import { SuspectNotebook } from './SuspectNotebook'

const cuoca = { id: 'c', name: 'Cuoca', publicInfo: 'Sta ai fornelli', accusable: true, playerName: 'Bruno' }
const characters = [cuoca]
const mine = { myCharacterId: 'io' }

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('SuspectNotebook', () => {
  it('mostra personaggio, interprete e appunti salvati', () => {
    render(<SuspectNotebook {...mine} characters={characters} notes={{ c: { text: 'mente', mark: null } }} onNote={vi.fn()} />)
    expect(screen.getByText('interpretato da Bruno')).toBeInTheDocument()
    expect(screen.getByLabelText('I tuoi appunti su Cuoca')).toHaveValue('mente')
  })

  it('salva 600 ms dopo l’ultima battuta', () => {
    const onNote = vi.fn()
    render(<SuspectNotebook {...mine} characters={characters} notes={{}} onNote={onNote} />)
    const field = screen.getByLabelText('I tuoi appunti su Cuoca')
    fireEvent.change(field, { target: { value: 'm' } })
    act(() => vi.advanceTimersByTime(500))
    fireEvent.change(field, { target: { value: 'me' } })
    act(() => vi.advanceTimersByTime(599))
    expect(onNote).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1))
    expect(onNote).toHaveBeenCalledExactlyOnceWith('c', { text: 'me' })
  })

  it('salva subito all’uscita dal campo e quando si cambia sezione', async () => {
    const onNote = vi.fn()
    const { unmount } = render(<SuspectNotebook {...mine} characters={characters} notes={{}} onNote={onNote} />)
    const field = screen.getByLabelText('I tuoi appunti su Cuoca')
    fireEvent.change(field, { target: { value: 'uno' } })
    fireEvent.blur(field)
    expect(onNote).toHaveBeenLastCalledWith('c', { text: 'uno' })
    fireEvent.change(field, { target: { value: 'due' } })
    unmount()
    await vi.advanceTimersByTimeAsync(0)
    expect(onNote).toHaveBeenLastCalledWith('c', { text: 'due' })
    expect(onNote).toHaveBeenCalledTimes(2)
  })

  it('segna subito quanto sospetti, e un secondo tocco toglie il segno', () => {
    const onNote = vi.fn()
    const { rerender } = render(<SuspectNotebook {...mine} characters={characters} notes={{}} onNote={onNote} />)
    const group = () => within(screen.getByRole('group', { name: 'Per te Cuoca è' }))
    fireEvent.click(group().getByRole('button', { name: 'Colpevole' }))
    expect(onNote).toHaveBeenLastCalledWith('c', { mark: 'suspect' })
    rerender(<SuspectNotebook {...mine} characters={characters} notes={{ c: { text: '', mark: 'suspect' } }} onNote={onNote} />)
    expect(group().getByRole('button', { name: 'Colpevole' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(group().getByRole('button', { name: 'Colpevole' }))
    expect(onNote).toHaveBeenLastCalledWith('c', { mark: null })
  })

  it('non chiede sospetti su di te né su chi non si può accusare', () => {
    const others = [{ ...cuoca, id: 'io', name: 'Conte' }, { ...cuoca, id: 'v', name: 'Vittima', accusable: false }]
    render(<SuspectNotebook {...mine} characters={others} notes={{}} onNote={vi.fn()} />)
    expect(screen.queryByRole('group')).toBeNull()
    expect(screen.getByText('sei tu')).toBeInTheDocument()
  })

  it('ha una pagina libera per le ipotesi', () => {
    const onNote = vi.fn()
    render(<SuspectNotebook {...mine} characters={characters} notes={{ [FREE_PAGE]: { text: 'il vino', mark: null } }} onNote={onNote} />)
    const field = screen.getByLabelText('Le tue ipotesi')
    expect(field).toHaveValue('il vino')
    fireEvent.change(field, { target: { value: 'il veleno' } })
    fireEvent.blur(field)
    expect(onNote).toHaveBeenLastCalledWith(FREE_PAGE, { text: 'il veleno' })
  })
})
