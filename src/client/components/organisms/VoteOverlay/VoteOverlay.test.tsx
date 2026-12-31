import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { VoteOverlay } from './VoteOverlay'

const character = (id: string, accusable = true) => ({ id, name: id, publicInfo: '', accusable, playerName: `gioca ${id}` })
const characters = [character('Conte'), character('Cuoca'), character('Medico'), character('Vittima', false)]
const activity = { kind: 'vote', endsAt: 60_000, duration: 60, myChoice: null, votesCast: 1, voters: 3 } as const

describe('VoteOverlay', () => {
  it('esclude il proprio personaggio e chi non è accusabile', () => {
    render(<VoteOverlay notes={{}} activity={activity} characters={characters} myCharacterId="Conte" clockOffset={-Date.now()} onVote={vi.fn()} />)
    expect(screen.getAllByRole('radio').map((r) => r.getAttribute('value'))).toEqual(['Cuoca', 'Medico'])
    expect(screen.getByText('Hanno votato 1 su 3')).toBeInTheDocument()
  })

  it('la scelta resta evidenziata e si può cambiare', async () => {
    const onVote = vi.fn(() => Promise.resolve())
    render(<VoteOverlay notes={{}} activity={{ ...activity, myChoice: 'Cuoca' }} characters={characters} myCharacterId="Conte" clockOffset={-Date.now()} onVote={onVote} />)
    expect(screen.getByRole('radio', { name: /Cuoca/ })).toBeChecked()
    await userEvent.click(screen.getByRole('radio', { name: /Medico/ }))
    expect(onVote).toHaveBeenCalledExactlyOnceWith('Medico')
  })

  it('dopo l’invio mostra ciò che risulta al server', async () => {
    render(<VoteOverlay notes={{}} activity={activity} characters={characters} myCharacterId="Conte" clockOffset={-Date.now()} onVote={() => Promise.resolve()} />)
    await userEvent.click(screen.getByRole('radio', { name: /Medico/ }))
    expect(screen.getByRole('radio', { name: /Medico/ })).not.toBeChecked()
  })

  it('accanto ai nomi ricorda i sospetti segnati nel taccuino', () => {
    const notes = { Cuoca: { text: '', mark: 'suspect' as const } }
    render(<VoteOverlay activity={activity} characters={characters} myCharacterId="Conte" clockOffset={-Date.now()} onVote={vi.fn()} notes={notes} />)
    expect(screen.getByRole('radio', { name: /Cuoca.*· per te: colpevole/ })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /gioca Medico$/ })).toBeInTheDocument()
  })

  it('chi non ha personaggio assiste', () => {
    render(<VoteOverlay notes={{}} activity={activity} characters={characters} myCharacterId={null} clockOffset={-Date.now()} onVote={vi.fn()} />)
    expect(screen.getByText('Stai assistendo a questa votazione')).toBeInTheDocument()
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
  })
})
