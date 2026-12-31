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
  const stop = vi.fn()
  const create = () => {
    const context = new FakeContext()
    contexts.push(context)
    return context as unknown as AudioContext
  }
  const sounds = new Sounds(create, (_, sound) => {
    heard.push(sound)
    return stop
  })
  return { sounds, heard, contexts, stop }
}

beforeEach(() => localStorage.clear())

describe('Sounds', () => {
  it('prima di un tocco non suona, e non lo fa in ritardo', () => {
    const { sounds, heard } = setup()
    sounds.play('thunder')
    void sounds.unlock()
    expect(heard).toEqual([])
    sounds.play('thunder')
    expect(heard).toEqual(['thunder'])
  })

  it('al primo tocco aspetta il permesso e poi suona', async () => {
    const { sounds, heard, stop } = setup()
    const silence = sounds.playOnTouch('opening')
    await vi.waitFor(() => expect(heard).toEqual(['opening']))
    silence()
    expect(stop).toHaveBeenCalledOnce()
  })

  it('zittito prima del permesso non suona più', async () => {
    const { sounds, heard } = setup()
    sounds.playOnTouch('opening')()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(heard).toEqual([])
  })

  it('spento non suona, e la scelta resta alla riapertura', () => {
    const { sounds, heard } = setup()
    void sounds.unlock()
    sounds.setEnabled(false)
    sounds.play('clue')
    expect(heard).toEqual([])
    expect(setup().sounds.enabled).toBe(false)
  })

  it('dopo il blocco del telefono riparte al primo tocco, senza creare altri contesti', () => {
    const { sounds, contexts } = setup()
    void sounds.unlock()
    contexts[0]!.state = 'interrupted'
    void sounds.unlock()
    expect(contexts).toHaveLength(1)
    expect(contexts[0]!.resume).toHaveBeenCalledTimes(2)
  })

  it('un browser senza audio non dà errori', () => {
    const sounds = new Sounds(() => null, () => () => undefined)
    void sounds.unlock()
    expect(() => sounds.play('tick')).not.toThrow()
  })
})
