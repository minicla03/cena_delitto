import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Clue } from '../../../../shared/story'
import { ClueEditor } from './ClueEditor'

const clue: Clue = { id: 'i', title: 'Guanto', text: '', actId: null, recipients: 'all' }
const props = {
  characters: [{ id: 'c', name: 'Conte' }, { id: 'u', name: 'Cuoca' }],
  acts: [{ id: 'a1', title: 'Il brindisi' }],
}
const setup = (value: Clue = clue) => {
  const onSave = vi.fn<(clue: Clue) => Promise<void>>(() => Promise.resolve())
  const onRemove = vi.fn(() => Promise.resolve())
  const { unmount } = render(<ClueEditor {...props} clue={value} onSave={onSave} onRemove={onRemove} />)
  return { onSave, onRemove, unmount }
}

describe('ClueEditor', () => {
  it('passa da tutti a personaggi scelti', async () => {
    const { onSave, unmount } = setup()
    await userEvent.click(screen.getByRole('radio', { name: 'Solo alcuni personaggi' }))
    expect(screen.getByText('Scegli almeno un personaggio, o non lo riceverà nessuno.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Cuoca' }))
    expect(screen.queryByText(/Scegli almeno/)).not.toBeInTheDocument()
    unmount()
    expect(onSave).toHaveBeenLastCalledWith({ ...clue, recipients: ['u'] })
  })

  it('eliminare chiede conferma e nomina l’indizio', async () => {
    const { onRemove } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Elimina indizio' }))
    expect(screen.getByRole('alertdialog', { name: 'Eliminare «Guanto»?' })).toBeInTheDocument()
    expect(onRemove).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Elimina' }))
    expect(onRemove).toHaveBeenCalledOnce()
  })

  it('eliminare scarta la bozza, che altrimenti ricreerebbe l’indizio', async () => {
    const { onSave, onRemove, unmount } = setup()
    await userEvent.type(screen.getByLabelText('Testo'), 'x')
    await userEvent.click(screen.getByRole('button', { name: 'Elimina indizio' }))
    await userEvent.click(screen.getByRole('button', { name: 'Elimina' }))
    unmount()
    expect(onRemove).toHaveBeenCalledOnce()
    expect(onSave).not.toHaveBeenCalled()
  })
})
