import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BlackoutControl } from './BlackoutControl'

const setup = (text: string | null = null) => {
  const onCommand = vi.fn(() => Promise.resolve())
  const view = render(<BlackoutControl code="ABC234" text={text} onCommand={onCommand} />)
  return { onCommand, ...view }
}
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))

beforeEach(() => localStorage.clear())

describe('BlackoutControl', () => {
  it('spegne le luci con la frase scritta, solo dopo la conferma', async () => {
    const { onCommand } = setup()
    const field = screen.getByLabelText('Frase sullo schermo nero')
    await userEvent.clear(field)
    await userEvent.type(field, 'Un urlo dal giardino.')
    await click('Spegni le luci')
    expect(onCommand).not.toHaveBeenCalled()
    await click('Spegni')
    expect(onCommand).toHaveBeenCalledExactlyOnceWith({ type: 'blackout.start', text: 'Un urlo dal giardino.' })
  })

  it('propone una frase e ricorda quella scritta cambiando sezione', async () => {
    const { unmount } = setup()
    const field = screen.getByLabelText('Frase sullo schermo nero')
    expect(field).toHaveValue('Le luci si spengono. Qualcuno grida.')
    await userEvent.clear(field)
    await userEvent.type(field, 'Buio.')
    unmount()
    setup()
    expect(screen.getByLabelText('Frase sullo schermo nero')).toHaveValue('Buio.')
  })

  it('al buio offre solo di riaccendere', async () => {
    const { onCommand } = setup('Buio.')
    expect(screen.queryByRole('button', { name: 'Spegni le luci' })).toBeNull()
    await click('Riaccendi le luci')
    expect(onCommand).toHaveBeenCalledExactlyOnceWith({ type: 'blackout.end' })
  })
})
