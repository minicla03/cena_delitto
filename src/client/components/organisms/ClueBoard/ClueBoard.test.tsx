import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Clue } from '../../../../shared/story'
import { ClueBoard } from './ClueBoard'

const clue = (id: string, actId: string | null, recipients: Clue['recipients'] = 'all'): Clue => ({ id, title: id, text: '', actId, recipients })
const props = {
  clues: [clue('vecchio', 'a1'), clue('attuale', 'a2', ['c']), clue('sbloccato', 'a2'), clue('nessuno', 'a2', [])],
  characters: [{ id: 'c', name: 'Conte' }],
  currentActId: 'a2',
  unlocked: { sbloccato: 5 },
}

describe('ClueBoard', () => {
  it('mette in cima gli indizi dell’atto corrente', () => {
    render(<ClueBoard {...props} onCommand={vi.fn()} />)
    const current = screen.getByRole('region', { name: 'Indizi di questo atto' })
    expect(within(current).getAllByRole('listitem')).toHaveLength(3)
    expect(within(screen.getByRole('region', { name: 'Altri indizi' })).getByText('vecchio')).toBeInTheDocument()
  })

  it('dice chi lo riceverà', () => {
    render(<ClueBoard {...props} onCommand={vi.fn()} />)
    expect(screen.getByText('Solo Conte')).toBeInTheDocument()
    expect(screen.getByText('Nessun destinatario')).toBeInTheDocument()
    expect(screen.getByText('Per tutti, sbloccato')).toBeInTheDocument()
  })

  it('sblocca e ritira', async () => {
    const onCommand = vi.fn(() => Promise.resolve())
    render(<ClueBoard {...props} onCommand={onCommand} />)
    await userEvent.click(screen.getByRole('button', { name: 'Sblocca attuale' }))
    expect(onCommand).toHaveBeenLastCalledWith({ type: 'clue.unlock', id: 'attuale' })
    await userEvent.click(screen.getByRole('button', { name: 'Ritira sbloccato' }))
    expect(onCommand).toHaveBeenLastCalledWith({ type: 'clue.withdraw', id: 'sbloccato' })
  })
})
