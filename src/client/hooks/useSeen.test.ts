import { act, renderHook } from '@testing-library/react'
import { useSeen } from './useSeen'

beforeEach(() => localStorage.clear())

describe('useSeen', () => {
  it('ricorda ciò che è stato visto anche dopo il ricaricamento', () => {
    const { result, rerender, unmount } = renderHook(({ ids }) => useSeen('k', ids), { initialProps: { ids: ['a'] } })
    expect([...result.current.unseen]).toEqual(['a'])
    act(() => result.current.markSeen())
    expect(result.current.unseen.size).toBe(0)
    rerender({ ids: ['a', 'b'] })
    expect([...result.current.unseen]).toEqual(['b'])
    unmount()
    const again = renderHook(() => useSeen('k', ['a', 'b']))
    expect([...again.result.current.unseen]).toEqual(['b'])
  })

  it('un archivio rovinato non blocca la pagina', () => {
    localStorage.setItem('k', '{rotto')
    expect(renderHook(() => useSeen('k', ['a'])).result.current.unseen.size).toBe(1)
  })
})
