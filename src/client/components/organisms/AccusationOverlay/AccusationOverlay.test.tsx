import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FREE_PAGE } from '../../../../shared/notebook'
import { AccusationOverlay } from './AccusationOverlay'

const character = (id: string) => ({ id, name: id, publicInfo: '', accusable: true, playerName: null })
const activity = { kind: 'accusation', endsAt: 180_000, duration: 180, mine: null } as const
const props = { characters: [character('Conte'), character('Cuoca')], myCharacterId: 'Conte', clockOffset: -Date.now(), notes: {} }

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

  it('salva anche ciò che si cambia mentre la bozza è in viaggio, e riprova se fallisce', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const answers: { resolve(): void; reject(): void }[] = []
    const onSubmit = vi.fn(() => new Promise<void>((resolve, reject) => answers.push({ resolve, reject: () => reject(new Error()) })))
    render(<AccusationOverlay {...props} characters={[...props.characters, character('Medico')]} activity={activity} onSubmit={onSubmit} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Cuoca' }))
    await vi.advanceTimersByTimeAsync(700)
    await userEvent.click(screen.getByRole('radio', { name: 'Medico' }))
    await act(async () => answers[0]!.resolve())
    await vi.advanceTimersByTimeAsync(700)
    const medico = { characterId: 'Medico', motive: '', weapon: '', confirmed: false }
    expect(onSubmit).toHaveBeenLastCalledWith(medico)
    await act(async () => answers[1]!.reject())
    await vi.advanceTimersByTimeAsync(700)
    expect(onSubmit).toHaveBeenCalledTimes(3)
    expect(onSubmit).toHaveBeenLastCalledWith(medico)
    vi.useRealTimers()
  })

  it('non dice confermata se al server non risulta', async () => {
    render(<AccusationOverlay {...props} activity={activity} onSubmit={() => Promise.resolve()} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Cuoca' }))
    await userEvent.click(screen.getByRole('button', { name: 'Conferma' }))
    expect(screen.queryByText('Accusa confermata')).toBeNull()
    expect(screen.getByRole('button', { name: 'Conferma' })).toBeEnabled()
  })

  it('permette di rileggere gli appunti mentre si accusa', () => {
    const notes = { Cuoca: { text: 'mente sul vino', mark: null }, [FREE_PAGE]: { text: 'è il veleno', mark: null }, Conte: { text: '', mark: null } }
    render(<AccusationOverlay {...props} notes={notes} activity={activity} onSubmit={vi.fn()} />)
    const recap = screen.getByText('Rileggi il tuo taccuino').closest('details')!
    expect(recap).toHaveTextContent('mente sul vino')
    expect(recap).toHaveTextContent('è il veleno')
    expect(recap).not.toHaveTextContent('Conte')
  })

  it('senza appunti non propone di rileggerli', () => {
    render(<AccusationOverlay {...props} activity={activity} onSubmit={vi.fn()} />)
    expect(screen.queryByText('Rileggi il tuo taccuino')).toBeNull()
  })

  it('dopo la conferma mostra l’accusa e permette di cambiarla', async () => {
    const mine = { characterId: 'Cuoca', motive: 'gelosia', weapon: 'veleno', confirmed: true }
    render(<AccusationOverlay {...props} activity={{ ...activity, mine }} onSubmit={() => Promise.resolve()} />)
    expect(screen.getByText('Accusa confermata')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cambia' }))
    expect(screen.getByLabelText('Movente')).toHaveValue('gelosia')
  })
})
