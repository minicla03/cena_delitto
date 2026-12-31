import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RoomSettings } from './RoomSettings'

describe('RoomSettings', () => {
  it('cambia una durata senza toccare le altre', async () => {
    const onCommand = vi.fn(() => Promise.resolve())
    const settings = { voteSeconds: 60, defenseSeconds: 60, accusationSeconds: 180 }
    render(<RoomSettings settings={settings} onCommand={onCommand} />)
    await userEvent.selectOptions(screen.getByLabelText('Votazione'), '1 minuto e 30')
    expect(onCommand).toHaveBeenLastCalledWith({ type: 'settings.save', settings: { ...settings, voteSeconds: 90 } })
  })
})
