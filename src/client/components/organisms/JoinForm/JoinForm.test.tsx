import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AppError } from '../../../errors'
import { JoinForm } from './JoinForm'

describe('JoinForm', () => {
  it('un doppio tocco su Entra invia una sola richiesta', async () => {
    const onJoin = vi.fn(() => new Promise<void>(() => undefined))
    render(<JoinForm onJoin={onJoin} />)
    await userEvent.type(screen.getByLabelText('Il tuo nome'), 'Anna')
    await userEvent.dblClick(screen.getByRole('button', { name: 'Entra' }))
    expect(onJoin).toHaveBeenCalledExactlyOnceWith('Anna')
  })

  it('mostra l’errore accanto al campo e conserva il nome scritto', async () => {
    render(<JoinForm onJoin={() => Promise.reject(new AppError('name_taken'))} />)
    await userEvent.type(screen.getByLabelText('Il tuo nome'), 'Anna{Enter}')
    const field = screen.getByLabelText('Il tuo nome')
    expect(await screen.findByRole('alert')).toHaveTextContent('Questo nome è già usato')
    expect(field).toHaveValue('Anna')
    expect(field).toHaveAccessibleDescription(/già usato/)
  })

  it('non invia un nome vuoto', async () => {
    const onJoin = vi.fn()
    render(<JoinForm onJoin={onJoin} />)
    await userEvent.type(screen.getByLabelText('Il tuo nome'), '  {Enter}')
    expect(onJoin).not.toHaveBeenCalled()
  })
})
