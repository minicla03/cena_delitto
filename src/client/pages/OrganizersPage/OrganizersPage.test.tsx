import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { OrganizersPage } from './OrganizersPage'

const fetchMock = vi.fn<typeof fetch>()
const answer = (status: number, body: unknown) => fetchMock.mockImplementationOnce(() => Promise.resolve(new Response(JSON.stringify(body), { status })))
const sent = () => JSON.parse(String(fetchMock.mock.lastCall?.[1]?.body)) as unknown

async function enter(organizers: { id: string; name: string }[]) {
  answer(200, { organizers })
  render(<MemoryRouter><OrganizersPage /></MemoryRouter>)
  await userEvent.type(screen.getByLabelText('Password organizzatore'), 'principale{Enter}')
  await screen.findByRole('heading', { name: 'Aggiungi un organizzatore' })
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

describe('OrganizersPage', () => {
  it('aggiunge un organizzatore con la sua password', async () => {
    await enter([])
    expect(screen.getByText('Per ora organizzi solo tu.')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Nome'), 'Marta')
    await userEvent.type(screen.getByLabelText('La sua password'), 'password-di-marta')
    answer(200, { organizers: [{ id: 'm', name: 'Marta' }] })
    await userEvent.click(screen.getByRole('button', { name: 'Salva' }))
    expect(sent()).toEqual({ password: 'principale', change: { type: 'save', name: 'Marta', password: 'password-di-marta' } })
    expect(await screen.findByRole('listitem')).toHaveTextContent('Marta')
    expect(screen.getByLabelText('La sua password')).toHaveValue('')
  })

  it('una password troppo corta non parte', async () => {
    await enter([])
    await userEvent.type(screen.getByLabelText('Nome'), 'Marta')
    await userEvent.type(screen.getByLabelText('La sua password'), 'corta')
    expect(screen.getByRole('button', { name: 'Salva' })).toBeDisabled()
  })

  it('se il server rifiuta lo dice e non cancella ciò che si è scritto', async () => {
    await enter([])
    await userEvent.type(screen.getByLabelText('Nome'), 'Marta')
    await userEvent.type(screen.getByLabelText('La sua password'), 'principale')
    answer(409, { error: 'password_taken' })
    await userEvent.click(screen.getByRole('button', { name: 'Salva' }))
    expect(await screen.findByText('Questa password è già usata. Scegline un’altra.')).toBeInTheDocument()
    expect(screen.getByLabelText('Nome')).toHaveValue('Marta')
  })

  it('toglie un organizzatore solo dopo conferma', async () => {
    await enter([{ id: 'm', name: 'Marta' }])
    await userEvent.click(screen.getByRole('button', { name: 'Togli Marta' }))
    expect(fetchMock).toHaveBeenCalledOnce()
    answer(200, { organizers: [] })
    await userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Togli' }))
    expect(sent()).toEqual({ password: 'principale', change: { type: 'remove', id: 'm' } })
    expect(await screen.findByText('Per ora organizzi solo tu.')).toBeInTheDocument()
  })
})
