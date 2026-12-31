import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { AdminActivity } from '../../../../shared/views'
import { ActivityControl } from './ActivityControl'

const setup = (activity: AdminActivity | null) => {
  const onCommand = vi.fn(() => Promise.resolve())
  render(<ActivityControl activity={activity} characterName="Cuoca" clockOffset={-Date.now()} onCommand={onCommand} />)
  return onCommand
}
const activity = (over: Partial<AdminActivity>): AdminActivity => ({
  kind: 'vote', endsAt: 60_000, duration: 60, characterId: null, done: 3, total: 8, ...over,
})
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))

describe('ActivityControl', () => {
  it('senza attività avvia votazione o accusa finale', async () => {
    const onCommand = setup(null)
    await click('Avvia una votazione')
    expect(onCommand).toHaveBeenLastCalledWith({ type: 'vote.start' })
    await click('Avvia l’accusa finale')
    await click('Avvia')
    expect(onCommand).toHaveBeenLastCalledWith({ type: 'accusation.start' })
  })

  it('durante un voto mostra solo quanti hanno votato', async () => {
    const onCommand = setup(activity({}))
    expect(screen.getByText('Hanno votato 3 su 8')).toBeInTheDocument()
    await click('Annulla la votazione')
    expect(onCommand).toHaveBeenLastCalledWith({ type: 'activity.cancel' })
  })

  it('avvia o salta la difesa', async () => {
    const onCommand = setup(activity({ kind: 'defense', characterId: 'c', endsAt: null }))
    expect(screen.getByRole('heading', { name: 'Tocca a Cuoca difendersi' })).toBeInTheDocument()
    await click('Avvia la difesa')
    expect(onCommand).toHaveBeenLastCalledWith({ type: 'defense.start' })
    await click('Salta')
    expect(onCommand).toHaveBeenLastCalledWith({ type: 'defense.skip' })
  })

  it('termina una difesa in corso', async () => {
    const onCommand = setup(activity({ kind: 'defense', characterId: 'c' }))
    await click('Termina ora')
    expect(onCommand).toHaveBeenLastCalledWith({ type: 'defense.end' })
  })

  it.each([
    ['Annulla l’accusa finale', activity({ kind: 'accusation' })],
    ['Rifai l’accusa', activity({ kind: 'awaitingReveal', endsAt: null })],
  ])('%s chiede conferma, perché butta le accuse scritte', async (label, current) => {
    const onCommand = setup(current)
    await click(label)
    expect(onCommand).not.toHaveBeenCalled()
    await click('Cancella le accuse')
    expect(onCommand).toHaveBeenLastCalledWith({ type: 'activity.cancel' })
  })

  it('rivelare la soluzione chiede conferma', async () => {
    const onCommand = setup(activity({ kind: 'awaitingReveal', endsAt: null }))
    await click('Rivela la soluzione')
    expect(onCommand).not.toHaveBeenCalled()
    await click('Rivela a tutti')
    expect(onCommand).toHaveBeenLastCalledWith({ type: 'accusation.reveal' })
  })
})
