import { render, screen } from '@testing-library/react'
import { RevealPanel } from './RevealPanel'

const outcome = {
  solution: 'È stata la cuoca.\nCol veleno.',
  guiltyIds: ['cuoca'],
  accusations: [
    { playerName: 'Anna', characterId: 'cuoca', motive: 'gelosia', weapon: '', correct: true },
    { playerName: 'Bruno', characterId: 'conte', motive: '', weapon: '', correct: false },
  ],
}

describe('RevealPanel', () => {
  it('mostra soluzione, colpevoli, accuse e chi ha indovinato', () => {
    render(<RevealPanel outcome={outcome} names={{ cuoca: 'Ersilia', conte: 'Conte' }} />)
    expect(screen.getByRole('heading', { name: 'Ersilia' })).toBeInTheDocument()
    expect(screen.getByText(/Col veleno/).textContent).toBe(outcome.solution)
    const [anna, bruno] = screen.getAllByRole('listitem')
    expect(anna).toHaveTextContent('Anna')
    expect(anna).toHaveTextContent('Ha indovinato')
    expect(anna).toHaveTextContent('gelosia')
    expect(bruno).not.toHaveTextContent('Ha indovinato')
  })

  it('se nessuno ha accusato lo dice', () => {
    render(<RevealPanel outcome={{ ...outcome, accusations: [] }} names={{}} />)
    expect(screen.getByText('Nessuno ha fatto un’accusa.')).toBeInTheDocument()
  })
})
