import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { saveSession, loadSession } from '../../services/session'
import { JoinPage } from './JoinPage'

const reply = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status }))
const fetchMock = vi.fn<typeof fetch>()

function open() {
  render(
    <MemoryRouter initialEntries={['/s/ABC234']}>
      <Routes>
        <Route path="/s/:code" element={<JoinPage />} />
        <Route path="/s/:code/gioco" element={<p>gioco</p>} />
        <Route path="/s/:code/regia" element={<p>regia</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

describe('JoinPage', () => {
  it('chi è già entrato passa direttamente al gioco', () => {
    saveSession('ABC234', 'player', 'token')
    fetchMock.mockImplementation(() => reply(200, { code: 'ABC234', title: '' }))
    open()
    expect(screen.getByText('gioco')).toBeInTheDocument()
  })

  it('l’organizzatore può tornare alla regia', async () => {
    fetchMock.mockImplementation(() => reply(200, { code: 'ABC234', title: '' }))
    open()
    await userEvent.click(await screen.findByRole('button', { name: 'Sono l’organizzatore' }))
    expect(screen.getByText('regia')).toBeInTheDocument()
  })

  it('una stanza inesistente lo dice chiaramente', async () => {
    fetchMock.mockImplementation(() => reply(404, { error: 'not_found' }))
    open()
    expect(await screen.findByText('Non troviamo questa stanza. Controlla il codice.')).toBeInTheDocument()
  })

  it('dopo l’ingresso mostra il codice di rientro, poi porta al gioco', async () => {
    fetchMock.mockImplementation((_, init) =>
      init?.method === 'POST'
        ? reply(201, { token: 'nuovo', rejoinCode: '123456' })
        : reply(200, { code: 'ABC234', title: 'Delitto in villa' }),
    )
    open()
    expect(await screen.findByRole('heading', { name: 'Delitto in villa' })).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Il tuo nome'), 'Anna{Enter}')
    expect(await screen.findByText('123456')).toBeInTheDocument()
    expect(screen.getByText(/Segnati questo codice/)).toBeInTheDocument()
    expect(loadSession('ABC234', 'player')).toBe('nuovo')
    await userEvent.click(screen.getByRole('button', { name: 'Vai al gioco' }))
    expect(screen.getByText('gioco')).toBeInTheDocument()
  })
})
