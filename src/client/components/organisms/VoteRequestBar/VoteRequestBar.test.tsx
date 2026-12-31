import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { VoteRequestBar } from './VoteRequestBar'

describe('VoteRequestBar', () => {
  it('chiede una votazione', async () => {
    const onRequest = vi.fn(() => Promise.resolve())
    render(<VoteRequestBar request={{ state: 'available', until: null }} clockOffset={-Date.now()} onRequest={onRequest} />)
    await userEvent.click(screen.getByRole('button', { name: 'Chiedi una votazione' }))
    expect(onRequest).toHaveBeenCalledOnce()
  })

  it('con una richiesta in attesa lo dice', () => {
    render(<VoteRequestBar request={{ state: 'pending', until: null }} clockOffset={-Date.now()} onRequest={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Richiesta inviata al regista' })).toBeDisabled()
  })

  it('dopo un rifiuto mostra quanto manca', () => {
    render(<VoteRequestBar request={{ state: 'cooldown', until: 95_000 }} clockOffset={-Date.now()} onRequest={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Potrai richiederla tra 1:35' })).toBeDisabled()
  })

  it('chi non può chiedere non vede nulla', () => {
    const { container } = render(<VoteRequestBar request={{ state: 'unavailable', until: null }} clockOffset={-Date.now()} onRequest={vi.fn()} />)
    expect(container).toBeEmptyDOMElement()
  })
})
