import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RosterTable } from './RosterTable'

const props = {
  players: [
    { id: 'p1', name: 'Anna', characterId: 'c', rejoinCode: '111111', online: true },
    { id: 'p2', name: 'Bruno', characterId: null, rejoinCode: '222222', online: false },
  ],
  characters: [{ id: 'c', name: 'Conte' }, { id: 'u', name: 'Cuoca' }],
}
const setup = () => {
  const onCommand = vi.fn(() => Promise.resolve())
  render(<RosterTable {...props} onCommand={onCommand} />)
  return onCommand
}

describe('RosterTable', () => {
  it('mostra collegamento e codice di rientro', () => {
    setup()
    expect(screen.getByText('collegato')).toBeInTheDocument()
    expect(screen.getByText('non collegato')).toBeInTheDocument()
    expect(screen.getByText('222222')).toBeInTheDocument()
  })

  it('assegna subito un personaggio libero', async () => {
    const onCommand = setup()
    await userEvent.selectOptions(screen.getByLabelText('Personaggio di Bruno'), 'Cuoca')
    expect(onCommand).toHaveBeenLastCalledWith({ type: 'player.assign', playerId: 'p2', characterId: 'u' })
  })

  it('un personaggio occupato chiede conferma e nomina chi lo perde', async () => {
    const onCommand = setup()
    await userEvent.selectOptions(screen.getByLabelText('Personaggio di Bruno'), 'c')
    expect(onCommand).not.toHaveBeenCalled()
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Anna resterà senza personaggio')
    await userEvent.click(screen.getByRole('button', { name: 'Assegna a Bruno' }))
    expect(onCommand).toHaveBeenLastCalledWith({ type: 'player.assign', playerId: 'p2', characterId: 'c' })
  })

  it('rimuovere chiede conferma', async () => {
    const onCommand = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Rimuovi Anna' }))
    await userEvent.click(screen.getByRole('button', { name: 'Rimuovi' }))
    expect(onCommand).toHaveBeenLastCalledWith({ type: 'player.remove', playerId: 'p1' })
  })
})
