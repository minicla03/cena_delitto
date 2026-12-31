import { direct } from './direction'
import { ctx, errorOf, makeRoom, must, NOW, running } from './test-support'
import { EMPTY_STORY } from '../shared/story'

describe('regia', () => {
  it('distribuisce i personaggi in preparazione', () => {
    const room = must(direct(makeRoom(), { type: 'cast.distribute' }, ctx()))
    expect(room).toMatchObject({ distributed: true, phase: 'preparation' })
  })

  it('iniziare porta al primo atto e distribuisce i personaggi', () => {
    const room = must(direct(makeRoom(), { type: 'game.start' }, ctx()))
    expect(room).toMatchObject({ phase: 'running', currentActId: 'a1', distributed: true })
  })

  it('si inizia anche senza atti', () => {
    const room = must(direct(makeRoom({ story: EMPTY_STORY }), { type: 'game.start' }, ctx()))
    expect(room).toMatchObject({ phase: 'running', currentActId: null })
  })

  it('non si inizia due volte', () => {
    expect(errorOf(direct(running(), { type: 'game.start' }, ctx()))).toBe('wrong_phase')
  })

  it('va avanti e indietro tra gli atti senza sbloccare indizi', () => {
    const forward = must(direct(running(), { type: 'act.goto', id: 'a2' }, ctx()))
    expect(forward).toMatchObject({ currentActId: 'a2', unlocked: {} })
    expect(must(direct(forward, { type: 'act.goto', id: 'a1' }, ctx())).currentActId).toBe('a1')
    expect(errorOf(direct(forward, { type: 'act.goto', id: 'x' }, ctx()))).toBe('not_found')
  })

  it('sblocca e ritira un indizio', () => {
    const open = must(direct(running(), { type: 'clue.unlock', id: 'c2' }, ctx()))
    expect(open.unlocked).toEqual({ c2: NOW })
    expect(must(direct(open, { type: 'clue.withdraw', id: 'c2' }, ctx())).unlocked).toEqual({})
    expect(errorOf(direct(running(), { type: 'clue.unlock', id: 'x' }, ctx()))).toBe('not_found')
  })

  it('sbloccare due volte conserva il primo momento', () => {
    const open = running({ unlocked: { c1: 5 } })
    expect(must(direct(open, { type: 'clue.unlock', id: 'c1' }, ctx())).unlocked).toEqual({ c1: 5 })
  })

  it('in preparazione non si sbloccano indizi né si cambia atto', () => {
    expect(errorOf(direct(makeRoom(), { type: 'clue.unlock', id: 'c1' }, ctx()))).toBe('wrong_phase')
    expect(errorOf(direct(makeRoom(), { type: 'act.goto', id: 'a1' }, ctx()))).toBe('wrong_phase')
  })

  it('salva le durate e rifiuta quelle fuori intervallo', () => {
    const settings = { voteSeconds: 90, defenseSeconds: 30, accusationSeconds: 600 }
    expect(must(direct(makeRoom(), { type: 'settings.save', settings }, ctx())).settings).toEqual(settings)
    for (const wrong of [{ voteSeconds: 29 }, { defenseSeconds: 301 }, { accusationSeconds: 601 }]) {
      const result = direct(makeRoom(), { type: 'settings.save', settings: { ...settings, ...wrong } }, ctx())
      expect(errorOf(result)).toBe('invalid')
    }
  })
})
