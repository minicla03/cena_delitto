import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CharacterEditor } from './CharacterEditor'

const character = { id: 'c', name: 'Conte', publicInfo: '', secrets: '', goal: '', costume: '', accusable: true, guilty: false }

describe('CharacterEditor', () => {
  it('distingue ciò che vedono tutti da ciò che vede solo chi lo interpreta', () => {
    render(<CharacterEditor character={character} onSave={vi.fn()} onRemove={vi.fn()} />)
    expect(screen.getByRole('group', { name: 'Lo vedono tutti' })).toContainElement(screen.getByLabelText('Descrizione pubblica'))
    expect(screen.getByRole('group', { name: 'Lo vede solo chi lo interpreta' })).toContainElement(screen.getByLabelText('Segreti'))
    expect(screen.getByRole('group', { name: 'Lo vedi solo tu' })).toContainElement(screen.getByRole('switch', { name: 'È colpevole' }))
  })

  it('salva le modifiche', async () => {
    const onSave = vi.fn(() => Promise.resolve())
    const { unmount } = render(<CharacterEditor character={character} onSave={onSave} onRemove={vi.fn()} />)
    await userEvent.click(screen.getByRole('switch', { name: 'È colpevole' }))
    await userEvent.type(screen.getByLabelText('Segreti'), 'x')
    unmount()
    expect(onSave).toHaveBeenLastCalledWith({ ...character, guilty: true, secrets: 'x' })
  })
})
