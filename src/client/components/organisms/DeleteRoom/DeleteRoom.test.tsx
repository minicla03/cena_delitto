import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DeleteRoom } from './DeleteRoom'

describe('DeleteRoom', () => {
  it('richiede di riscrivere il codice', async () => {
    const onDelete = vi.fn(() => Promise.resolve())
    render(<DeleteRoom code="ABC234" onDelete={onDelete} />)
    const button = screen.getByRole('button', { name: 'Elimina la stanza' })
    expect(button).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Scrivi ABC234 per confermare'), 'abc234')
    await userEvent.click(button)
    expect(onDelete).toHaveBeenCalledOnce()
  })
})
