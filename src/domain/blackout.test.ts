import { applyCommand, expire, nextDeadline } from './apply'
import { admin, ctx, errorOf, makeRoom, must, NOW, running } from './test-support'
import { adminView, playerView } from './views'

const TEXT = 'Le luci si spengono. Qualcuno grida.'
const start = { type: 'blackout.start', text: TEXT } as const
const MINUTE = 60_000

describe('colpo di scena', () => {
  it('spegne le luci a tutti con la frase scelta, finché l’admin non le riaccende', () => {
    const dark = must(applyCommand(running(), admin, start, ctx()))
    expect(playerView(dark, 'anna', NOW).blackout).toEqual({ id: 'id1', text: TEXT })
    expect(adminView(dark, new Set(), NOW).blackout).toEqual({ id: 'id1', text: TEXT })
    const lit = must(applyCommand(dark, admin, { type: 'blackout.end' }, ctx()))
    expect(playerView(lit, 'anna', NOW).blackout).toBeNull()
  })

  it('le luci si riaccendono da sole dopo 3 minuti', () => {
    const dark = must(applyCommand(running(), admin, start, ctx()))
    expect(nextDeadline(dark)).toBe(NOW + 3 * MINUTE)
    expect(expire(dark, ctx(NOW + 3 * MINUTE - 1))).toBe(dark)
    expect(expire(dark, ctx(NOW + 3 * MINUTE)).blackout).toBeNull()
  })

  it('al buio si possono preparare atto e indizi', () => {
    let room = must(applyCommand(running(), admin, start, ctx()))
    room = must(applyCommand(room, admin, { type: 'act.goto', id: 'a2' }, ctx()))
    room = must(applyCommand(room, admin, { type: 'clue.unlock', id: 'c1' }, ctx()))
    expect(room.blackout).not.toBeNull()
  })

  it('avviare un voto o l’accusa finale riaccende le luci', () => {
    for (const type of ['vote.start', 'accusation.start'] as const) {
      const dark = must(applyCommand(running(), admin, start, ctx()))
      expect(must(applyCommand(dark, admin, { type }, ctx())).blackout).toBeNull()
    }
  })

  it('non interrompe un voto e vale solo a serata in corso', () => {
    const voting = must(applyCommand(running(), admin, { type: 'vote.start' }, ctx()))
    expect(errorOf(applyCommand(voting, admin, start, ctx()))).toBe('busy')
    for (const room of [makeRoom(), makeRoom({ phase: 'concluded' })])
      expect(errorOf(applyCommand(room, admin, start, ctx()))).toBe('wrong_phase')
  })
})
