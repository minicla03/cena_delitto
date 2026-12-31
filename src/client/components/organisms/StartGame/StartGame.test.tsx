import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StartGame } from './StartGame'

const ready = { unassigned: [], hasCulprit: true, hasSolution: true, distributed: false }

describe('StartGame', () => {
  it('elenca ciò che manca ma lascia proseguire', async () => {
    const onCommand = vi.fn(() => Promise.resolve())
    render(<StartGame {...ready} unassigned={['Anna', 'Bruno']} hasCulprit={false} hasSolution={false} onCommand={onCommand} />)
    await userEvent.click(screen.getByRole('button', { name: 'Inizia la serata' }))
    const dialog = screen.getByRole('alertdialog')
    expect(dialog).toHaveTextContent('Senza personaggio: Anna, Bruno')
    expect(dialog).toHaveTextContent('Nessun personaggio è segnato come colpevole')
    expect(dialog).toHaveTextContent('Manca la soluzione')
    await userEvent.click(screen.getByRole('button', { name: 'Inizia' }))
    expect(onCommand).toHaveBeenLastCalledWith({ type: 'game.start' })
  })

  it('distribuisce i personaggi una volta sola', async () => {
    const onCommand = vi.fn(() => Promise.resolve())
    const { rerender } = render(<StartGame {...ready} onCommand={onCommand} />)
    await userEvent.click(screen.getByRole('button', { name: 'Distribuisci i personaggi' }))
    expect(onCommand).toHaveBeenLastCalledWith({ type: 'cast.distribute' })
    rerender(<StartGame {...ready} distributed onCommand={onCommand} />)
    expect(screen.queryByRole('button', { name: 'Distribuisci i personaggi' })).not.toBeInTheDocument()
  })
})
