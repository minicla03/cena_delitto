import { render, screen } from '@testing-library/react'
import { DefenseOverlay } from './DefenseOverlay'

const base = { characterName: 'Cuoca', clockOffset: -Date.now(), duration: 60 }

describe('DefenseOverlay', () => {
  it('avvisa chi si deve difendere', () => {
    render(<DefenseOverlay {...base} mine endsAt={60_000} />)
    expect(screen.getByRole('heading', { name: 'Tocca a te: difenditi' })).toBeInTheDocument()
    expect(screen.getByRole('timer')).toHaveTextContent('1:00')
  })

  it('agli altri dice chi parla', () => {
    render(<DefenseOverlay {...base} mine={false} endsAt={60_000} />)
    expect(screen.getByRole('heading', { name: 'Si difende Cuoca' })).toBeInTheDocument()
  })

  it('prima del via non mostra il tempo', () => {
    render(<DefenseOverlay {...base} mine endsAt={null} />)
    expect(screen.queryByRole('timer')).not.toBeInTheDocument()
    expect(screen.getByText('Il regista sta per dare il via')).toBeInTheDocument()
  })
})
