import { act, renderHook } from '@testing-library/react'
import { useDraft } from './useDraft'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

type Value = { text: string }

function setup(save: (value: Value) => Promise<void>) {
  return renderHook(({ remote }) => useDraft(remote, save), { initialProps: { remote: { text: 'a' } } })
}
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

describe('useDraft', () => {
  it('salva 600 ms dopo l’ultima modifica', async () => {
    const save = vi.fn(() => Promise.resolve())
    const { result } = setup(save)
    act(() => result.current.change({ text: 'b' }))
    await wait(400)
    act(() => result.current.change({ text: 'bc' }))
    expect(result.current.status).toBe('saving')
    await wait(599)
    expect(save).not.toHaveBeenCalled()
    await wait(1)
    expect(save).toHaveBeenCalledExactlyOnceWith({ text: 'bc' })
    expect(result.current.status).toBe('saved')
  })

  it('un aggiornamento in arrivo non sovrascrive una bozza, ma aggiorna un campo fermo', async () => {
    const { result, rerender } = setup(() => Promise.resolve())
    rerender({ remote: { text: 'da un altro dispositivo' } })
    expect(result.current.value.text).toBe('da un altro dispositivo')
    act(() => result.current.change({ text: 'sto scrivendo' }))
    rerender({ remote: { text: 'altro' } })
    expect(result.current.value.text).toBe('sto scrivendo')
  })

  it('ciò che si scrive durante un salvataggio viene salvato dopo', async () => {
    let finish = () => {}
    const save = vi.fn(() => new Promise<void>((resolve) => { finish = resolve }))
    const { result, rerender } = setup(save)
    act(() => result.current.change({ text: 'uno' }))
    await wait(600)
    act(() => result.current.change({ text: 'uno due' }))
    rerender({ remote: { text: 'uno' } })
    await act(async () => finish())
    expect(result.current.value.text).toBe('uno due')
    await wait(600)
    expect(save).toHaveBeenLastCalledWith({ text: 'uno due' })
  })

  it('se il salvataggio fallisce il testo resta e si ritenta', async () => {
    const save = vi.fn<(value: Value) => Promise<void>>().mockRejectedValueOnce(new Error('offline')).mockResolvedValue()
    const { result } = setup(save)
    act(() => result.current.change({ text: 'b' }))
    await wait(600)
    expect(result.current).toMatchObject({ value: { text: 'b' }, status: 'error' })
    await wait(3000)
    expect(save).toHaveBeenCalledTimes(2)
    expect(result.current.status).toBe('saved')
  })

  it('chiudendo la sezione salva subito ciò che manca', () => {
    const save = vi.fn(() => Promise.resolve())
    const { result, unmount } = setup(save)
    act(() => result.current.change({ text: 'b' }))
    unmount()
    expect(save).toHaveBeenCalledExactlyOnceWith({ text: 'b' })
  })
})
