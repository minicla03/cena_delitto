import { adminRooms, clearSession, saveSession } from './session'

beforeEach(() => localStorage.clear())

describe('adminRooms', () => {
  it('elenca solo le stanze che questo dispositivo dirige', () => {
    saveSession('ZZZ999', 'admin', 'a')
    saveSession('ABC234', 'admin', 'b')
    saveSession('GIOCO2', 'player', 'c')
    localStorage.setItem('cena:colpo:ABC234', 'Buio.')
    expect(adminRooms()).toEqual(['ABC234', 'ZZZ999'])
    clearSession('ABC234', 'admin')
    expect(adminRooms()).toEqual(['ZZZ999'])
  })

  it('senza archivio ricorda quelle aperte in questa visita', () => {
    const denied = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('vietato') })
    saveSession('ABC234', 'admin', 'a')
    denied.mockRestore()
    expect(adminRooms()).toEqual(['ABC234'])
    clearSession('ABC234', 'admin')
  })
})
