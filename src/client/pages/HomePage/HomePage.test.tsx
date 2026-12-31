import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { adminRooms, saveSession } from '../../services/session'
import { HomePage } from './HomePage'

const reply = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status }))
const fetchMock = vi.fn<typeof fetch>()

function open() {
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/s/ABC234/regia" element={<p>regia</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

describe('HomePage', () => {
  it('chi non dirige nessuna stanza non vede l’elenco', () => {
    open()
    expect(screen.queryByRole('heading', { name: 'Le tue stanze' })).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('riapre con un tocco la regia di una stanza creata qui', async () => {
    saveSession('ABC234', 'admin', 'token')
    fetchMock.mockImplementation(() => reply(200, { code: 'ABC234', title: 'Delitto in villa' }))
    open()
    await userEvent.click(await screen.findByRole('button', { name: /Delitto in villa.*ABC234/ }))
    expect(screen.getByText('regia')).toBeInTheDocument()
  })

  it('dimentica una stanza che non esiste più', async () => {
    saveSession('ABC234', 'admin', 'token')
    fetchMock.mockImplementation(() => reply(404, { error: 'not_found' }))
    open()
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Le tue stanze' })).toBeNull())
    expect(adminRooms()).toEqual([])
  })

  it('senza rete la stanza resta in elenco col suo codice', async () => {
    saveSession('ABC234', 'admin', 'token')
    fetchMock.mockImplementation(() => Promise.reject(new TypeError('rete')))
    open()
    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(await screen.findByRole('button', { name: /ABC234/ })).toBeInTheDocument()
    expect(adminRooms()).toEqual(['ABC234'])
  })
})
