import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { PlayerActivity, PlayerView } from '../../../shared/views'
import { PlayerOverlay } from './PlayerOverlay'

const character = (id: string) => ({ id, name: id, publicInfo: '', accusable: true, playerName: null })
const later = Date.now() + 60_000

function screenOf(activity: PlayerActivity, mine = 'Conte') {
  const view = { activity, blackout: null, characters: ['Conte', 'Cuoca', 'Medico'].map(character), me: { sheet: { id: mine } } } as unknown as PlayerView
  const send = () => Promise.resolve()
  return <div>{PlayerOverlay({ view, clockOffset: 0, notes: {}, unseenVote: null, onVoteSeen: () => undefined, onVote: send, onAccuse: send })}</div>
}
const vote = (endsAt: number, myChoice: string | null = null): PlayerActivity =>
  ({ kind: 'vote', endsAt, duration: 60, myChoice, votesCast: 0, voters: 3 })
const accusation = (endsAt: number, confirmed = false): PlayerActivity => ({
  kind: 'accusation', endsAt, duration: 180, mine: confirmed ? { characterId: 'Cuoca', motive: '', weapon: '', confirmed } : null,
})

describe('PlayerOverlay', () => {
  it('il buio copre ogni altra cosa, risultati compresi', () => {
    const view = { activity: null, blackout: { id: 'b1', text: 'Qualcuno grida.' }, characters: [], me: { sheet: null } } as unknown as PlayerView
    const result = { id: 'v', closedAt: 0, tally: [], abstained: 0, topIds: [] }
    render(<div>{PlayerOverlay({ view, clockOffset: 0, notes: {}, unseenVote: result, onVoteSeen: vi.fn(), onVote: vi.fn(), onAccuse: vi.fn() })}</div>)
    expect(screen.getByRole('dialog', { name: 'Le luci sono spente' })).toHaveTextContent('Qualcuno grida.')
  })

  it('una nuova votazione non eredita la scelta della precedente', async () => {
    const { rerender } = render(screenOf(vote(later)))
    await userEvent.click(screen.getByRole('radio', { name: 'Cuoca' }))
    rerender(screenOf(vote(later + 90_000)))
    expect(screen.getByRole('radio', { name: 'Cuoca' })).not.toBeChecked()
  })

  it('chi cambia personaggio durante il voto vede che deve rivotare', async () => {
    const { rerender } = render(screenOf(vote(later)))
    await userEvent.click(screen.getByRole('radio', { name: 'Cuoca' }))
    rerender(screenOf(vote(later, 'Cuoca')))
    rerender(screenOf(vote(later), 'Medico'))
    expect(screen.getByRole('radio', { name: 'Cuoca' })).not.toBeChecked()
  })

  it('un’accusa rifatta riparte vuota', () => {
    const { rerender } = render(screenOf(accusation(later, true)))
    expect(screen.getByText('Accusa confermata')).toBeInTheDocument()
    rerender(screenOf(accusation(later + 90_000)))
    expect(screen.queryByText('Accusa confermata')).toBeNull()
    expect(screen.getByRole('radio', { name: 'Cuoca' })).not.toBeChecked()
  })
})
