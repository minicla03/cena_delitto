import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { saveSession } from '../../services/session'
import { sounds } from '../../services/sound/sounds'
import { Splash } from './Splash'

const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><Splash /></MemoryRouter>)
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const LINE = 'Stasera qualcuno mente.'
const INVITE = 'Tocca per accendere la candela'
const stop = vi.fn()
const play = vi.spyOn(sounds, 'playOnTouch').mockReturnValue(stop)

beforeEach(() => {
  vi.useFakeTimers()
  play.mockClear()
  localStorage.clear()
  sessionStorage.clear()
})
afterEach(() => vi.useRealTimers())

describe('Splash', () => {
  it.each(['/', '/s/ABC234'])('aprendo %s aspetta un tocco, poi la scena dura 4 secondi', (path) => {
    open(path)
    pass(60_000)
    expect(play).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText(INVITE))
    expect(screen.queryByText(INVITE)).toBeNull()
    expect(play).toHaveBeenCalledExactlyOnceWith('opening')
    pass(3000)
    expect(screen.getByText(LINE)).toBeInTheDocument()
    pass(600)
    pass(400)
    expect(screen.queryByText(LINE)).toBeNull()
    expect(stop).not.toHaveBeenCalled()
  })

  it('un secondo tocco, o un tasto, salta la scena e zittisce il suono', () => {
    for (const touch of [() => fireEvent.click(screen.getByText(LINE)), () => fireEvent.keyDown(window, { key: 'Enter' })]) {
      sessionStorage.clear()
      stop.mockClear()
      const { unmount } = open('/')
      touch()
      touch()
      pass(400)
      expect(screen.queryByText(LINE)).toBeNull()
      expect(stop).toHaveBeenCalledOnce()
      unmount()
    }
  })

  it('ricaricando la pagina non ricompare', () => {
    const { unmount } = open('/')
    fireEvent.click(screen.getByText(INVITE))
    unmount()
    open('/')
    expect(screen.queryByText(LINE)).toBeNull()
  })

  it.each(['/s/ABC234/gioco', '/s/ABC234/regia', '/s/ABC234/regia/accesso'])('non fa aspettare chi è già in partita: %s', (path) => {
    open(path)
    expect(screen.queryByText(LINE)).toBeNull()
  })

  it('non fa aspettare chi riapre il link di una stanza in cui è già entrato', () => {
    saveSession('ABC234', 'player', 'token')
    open('/s/abc234')
    expect(screen.queryByText(LINE)).toBeNull()
  })

  it('non si frappone tra la pagina e un lettore di schermo', () => {
    open('/')
    expect(screen.queryByRole('heading')).toBeNull()
  })
})
