import { Sounds } from './sounds'
import type { Sound } from './synth'

class FakeContext {
  state = 'suspended'
  currentTime = 0
  destination = {}
  resume = vi.fn(() => {
    this.state = 'running'
    return Promise.resolve()
  })
}

function setup() {
  const contexts: FakeContext[] = []
  const heard: Sound[] = []
  const create = () => {
    const context = new FakeContext()
    contexts.push(context)
    return context as unknown as AudioContext
  }
  const sounds = new Sounds(create, (_, sound) => heard.push(sound))
  return { sounds, heard, contexts }
}

beforeEach(() => localStorage.clear())

describe('Sounds', () => {
  it('prima di un tocco non suona, e non lo fa in ritardo', () => {
    const { sounds, heard } = setup()
    sounds.play('thunder')
    sounds.unlock()
    expect(heard).toEqual([])
    sounds.play('thunder')
    expect(heard).toEqual(['thunder'])
  })

  it('spento non suona, e la scelta resta alla riapertura', () => {
    const { sounds, heard } = setup()
    sounds.unlock()
    sounds.setEnabled(false)
    sounds.play('clue')
    expect(heard).toEqual([])
    expect(setup().sounds.enabled).toBe(false)
  })

  it('dopo il blocco del telefono riparte al primo tocco, senza creare altri contesti', () => {
    const { sounds, contexts } = setup()
    sounds.unlock()
    contexts[0]!.state = 'interrupted'
    sounds.unlock()
    expect(contexts).toHaveLength(1)
    expect(contexts[0]!.resume).toHaveBeenCalledTimes(2)
  })

  it('un browser senza audio non dà errori', () => {
    const sounds = new Sounds(() => null, vi.fn())
    sounds.unlock()
    expect(() => sounds.play('tick')).not.toThrow()
  })
})
