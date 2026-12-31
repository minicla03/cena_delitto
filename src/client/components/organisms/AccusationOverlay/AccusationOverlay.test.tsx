import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AccusationOverlay } from './AccusationOverlay'

const character = (id: string) => ({ id, name: id, publicInfo: '', accusable: true, playerName: null })
const activity = { kind: 'accusation', endsAt: 180_000, duration: 180, mine: null } as const
const props = { characters: [character('Conte'), character('Cuoca')], myCharacterId: 'Conte', clockOffset: -Date.now() }

describe('AccusationOverlay', () => {
  it('conferma l’accusa anche senza movente e arma', async () => {
    const onSubmit = vi.fn(() => Promise.resolve())
    render(<AccusationOverlay {...props} activity={activity} onSubmit={onSubmit} />)
    expect(screen.getByRole('button', { name: 'Conferma' })).toBeDisabled()
    await userEvent.click(screen.getByRole('radio', { name: 'Cuoca' }))
    await userEvent.click(screen.getByRole('button', { name: 'Conferma' }))
    expect(onSubmit).toHaveBeenLastCalledWith({ characterId: 'Cuoca', motive: '', weapon: '', confirmed: true })
  })

  it('il testo in corso sopravvive a un aggiornamento in arrivo', async () => {
    const onSubmit = vi.fn(() => Promise.resolve())
    const { rerender } = render(<AccusationOverlay {...props} activity={activity} onSubmit={onSubmit} />)
    await userEvent.type(screen.getByLabelText('Movente'), 'gelosia')
    rerender(<AccusationOverlay {...props} clockOffset={5 - Date.now()} activity={{ ...activity }} onSubmit={onSubmit} />)
    expect(screen.getByLabelText('Movente')).toHaveValue('gelosia')
  })

  it('manda la bozza prima della conferma, così il tempo scaduto non la perde', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const onSubmit = vi.fn(() => Promise.resolve())
    render(<AccusationOverlay {...props} activity={activity} onSubmit={onSubmit} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Cuoca' }))
    await vi.advanceTimersByTimeAsync(700)
    expect(onSubmit).toHaveBeenCalledWith({ characterId: 'Cuoca', motive: '', weapon: '', confirmed: false })
    vi.useRealTimers()
  })

  it('dopo la conferma mostra l’accusa e permette di cambiarla', async () => {
    const mine = { characterId: 'Cuoca', motive: 'gelosia', weapon: 'veleno', confirmed: true }
    render(<AccusationOverlay {...props} activity={{ ...activity, mine }} onSubmit={() => Promise.resolve()} />)
    expect(screen.getByText('Accusa confermata')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cambia' }))
    expect(screen.getByLabelText('Movente')).toHaveValue('gelosia')
  })
})
