import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { saveSession } from '../../services/session'
import { Splash } from './Splash'

const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><Splash /></MemoryRouter>)
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const LINE = 'Stasera qualcuno mente.'

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  sessionStorage.clear()
})
afterEach(() => vi.useRealTimers())

describe('Splash', () => {
  it.each(['/', '/s/ABC234'])('compare aprendo %s e se ne va da sola in 4 secondi', (path) => {
    open(path)
    expect(screen.getByText(LINE)).toBeInTheDocument()
    pass(3000)
    expect(screen.getByText(LINE)).toBeInTheDocument()
    pass(600)
    pass(400)
    expect(screen.queryByText(LINE)).toBeNull()
  })

  it('si salta con un tocco o con un tasto', () => {
    for (const skip of [() => fireEvent.click(screen.getByText(LINE)), () => fireEvent.keyDown(window, { key: 'Tab' })]) {
      sessionStorage.clear()
      const { unmount } = open('/')
      skip()
      pass(400)
      expect(screen.queryByText(LINE)).toBeNull()
      unmount()
    }
  })

  it('ricaricando la pagina non ricompare', () => {
    open('/').unmount()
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
