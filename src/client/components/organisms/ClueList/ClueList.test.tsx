import { render, screen } from '@testing-library/react'
import { ClueList } from './ClueList'

const clue = (id: string, isPrivate = false) => ({ id, title: `Indizio ${id}`, text: 'a\nb', private: isPrivate, unlockedAt: 1 })

describe('ClueList', () => {
  it('segna i nuovi e i privati', () => {
    render(<ClueList clues={[clue('1', true), clue('2')]} newIds={new Set(['1'])} />)
    const [first, second] = screen.getAllByRole('article')
    expect(first).toHaveTextContent('Nuovo, solo per te')
    expect(second).toHaveTextContent('Per tutti')
    expect(second).not.toHaveTextContent('Nuovo')
  })

  it('senza indizi invita ad aspettare', () => {
    render(<ClueList clues={[]} newIds={new Set()} />)
    expect(screen.getByText(/Ancora nessun indizio/)).toBeInTheDocument()
  })
})
