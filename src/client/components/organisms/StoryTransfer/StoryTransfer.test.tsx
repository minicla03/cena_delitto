import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EMPTY_STORY } from '../../../../shared/story'
import { storyFile } from '../../../../shared/story-file'
import { StoryTransfer } from './StoryTransfer'

const other = { ...EMPTY_STORY, title: 'Altra storia' }
const file = (text: string) => new File([text], 'storia.json', { type: 'application/json' })

function setup(canImport = true) {
  const onImport = vi.fn(() => Promise.resolve())
  const onExport = vi.fn()
  render(<StoryTransfer canImport={canImport} onImport={onImport} onExport={onExport} />)
  return { onImport, onExport }
}

describe('StoryTransfer', () => {
  it('scarica la storia', async () => {
    const { onExport } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Scarica una copia' }))
    expect(onExport).toHaveBeenCalledOnce()
  })

  it('importa solo dopo la conferma', async () => {
    const { onImport } = setup()
    await userEvent.upload(screen.getByLabelText('Carica una storia'), file(storyFile(other)))
    expect(await screen.findByRole('alertdialog')).toHaveTextContent('Altra storia')
    expect(onImport).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Sostituisci' }))
    expect(onImport).toHaveBeenCalledExactlyOnceWith(other)
  })

  it('un file estraneo mostra un messaggio e non cambia nulla', async () => {
    const { onImport } = setup()
    await userEvent.upload(screen.getByLabelText('Carica una storia'), file('ciao'))
    expect(await screen.findByText('Questo file non contiene una storia valida.')).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(onImport).not.toHaveBeenCalled()
  })

  it('a serata iniziata si può solo scaricare', () => {
    setup(false)
    expect(screen.queryByLabelText('Carica una storia')).toBeNull()
    expect(screen.getByRole('button', { name: 'Scarica una copia' })).toBeInTheDocument()
  })
})
