import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConfirmDialog } from './ConfirmDialog'

const setup = () => {
  const props = { onConfirm: vi.fn(), onCancel: vi.fn() }
  render(<ConfirmDialog title="Eliminare Conte?" confirmLabel="Elimina" {...props}>Non si può annullare.</ConfirmDialog>)
  return props
}

describe('ConfirmDialog', () => {
  it('ha un nome accessibile e parte da Annulla, la scelta sicura', () => {
    setup()
    expect(screen.getByRole('alertdialog', { name: 'Eliminare Conte?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Annulla' })).toHaveFocus()
  })

  it('si usa da tastiera: Esc annulla, Tab resta dentro', async () => {
    const { onCancel, onConfirm } = setup()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Elimina' })).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Annulla' })).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('conferma', async () => {
    const { onConfirm } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Elimina' }))
    expect(onConfirm).toHaveBeenCalledOnce()
  })
})
