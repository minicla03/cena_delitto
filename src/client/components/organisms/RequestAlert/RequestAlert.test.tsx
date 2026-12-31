import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RequestAlert } from './RequestAlert'

describe('RequestAlert', () => {
  it('dice chi chiede e permette di avviare o ignorare', async () => {
    const onCommand = vi.fn(() => Promise.resolve())
    render(<RequestAlert playerName="Anna" seconds={60} onCommand={onCommand} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Anna chiede una votazione')
    await userEvent.click(screen.getByRole('button', { name: 'Avvia, 60 s' }))
    expect(onCommand).toHaveBeenLastCalledWith({ type: 'vote.start' })
    await userEvent.click(screen.getByRole('button', { name: 'Ignora' }))
    expect(onCommand).toHaveBeenLastCalledWith({ type: 'vote.ignore' })
  })
})
