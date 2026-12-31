export type Sound = 'thunder' | 'seal' | 'clue' | 'tick'

/** Suoni costruiti al momento: niente file da scaricare. */
export function synthesize(context: BaseAudioContext, sound: Sound): void {
  const output = context.createDynamicsCompressor()
  output.connect(context.destination)
  RECIPES[sound](context, output, context.currentTime + 0.02)
}

type Recipe = (context: BaseAudioContext, output: AudioNode, at: number) => void

const RECIPES: Record<Sound, Recipe> = {
  /** Schianto, poi un brontolio che si allontana a ondate. */
  thunder(context, output, at) {
    noise(context, output, { at, lasts: 0.5, peak: 0.7, filter: 'highpass', from: 900, to: 300 })
    const rolls = [
      { delay: 0.05, lasts: 1.6, peak: 1 },
      { delay: 0.7, lasts: 1.8, peak: 0.6 },
      { delay: 1.7, lasts: 3, peak: 0.45 },
    ]
    for (const { delay, lasts, peak } of rolls)
      noise(context, output, { at: at + delay, lasts, peak, filter: 'lowpass', from: 520, to: 70 })
    tone(context, output, { at, lasts: 2.5, peak: 0.6, from: 70, to: 32 })
  },

  /** Ceralacca che si spezza. */
  seal(context, output, at) {
    noise(context, output, { at, lasts: 0.05, peak: 0.8, filter: 'bandpass', from: 2400, to: 1500 })
    noise(context, output, { at: at + 0.07, lasts: 0.09, peak: 0.55, filter: 'bandpass', from: 1500, to: 700 })
    tone(context, output, { at, lasts: 0.14, peak: 0.5, from: 170, to: 65 })
  },

  /** Rintocco di pendola. */
  clue(context, output, at) {
    const partials = [
      { ratio: 1, peak: 0.34, lasts: 2.6 },
      { ratio: 2.01, peak: 0.17, lasts: 1.7 },
      { ratio: 2.76, peak: 0.12, lasts: 1.1 },
      { ratio: 5.4, peak: 0.05, lasts: 0.4 },
    ]
    for (const { ratio, peak, lasts } of partials) tone(context, output, { at, lasts, peak, from: 392 * ratio, to: 392 * ratio })
  },

  tick(context, output, at) {
    noise(context, output, { at, lasts: 0.04, peak: 1, filter: 'bandpass', from: 3200, to: 2200 })
    tone(context, output, { at, lasts: 0.05, peak: 0.45, from: 1100, to: 800 })
  },
}

interface Burst {
  at: number
  lasts: number
  peak: number
  /** Frequenze di partenza e di arrivo, in hertz. */
  from: number
  to: number
}

function tone(context: BaseAudioContext, output: AudioNode, burst: Burst): void {
  const source = context.createOscillator()
  sweep(source.frequency, burst)
  source.connect(fading(context, burst)).connect(output)
  source.start(burst.at)
  source.stop(burst.at + burst.lasts)
}

function noise(context: BaseAudioContext, output: AudioNode, burst: Burst & { filter: BiquadFilterType }): void {
  const source = context.createBufferSource()
  source.buffer = whiteNoise(context)
  source.loop = true
  const filter = context.createBiquadFilter()
  filter.type = burst.filter
  sweep(filter.frequency, burst)
  source.connect(filter).connect(fading(context, burst)).connect(output)
  source.start(burst.at)
  source.stop(burst.at + burst.lasts)
}

function sweep(frequency: AudioParam, { at, lasts, from, to }: Burst): void {
  frequency.setValueAtTime(from, at)
  frequency.exponentialRampToValueAtTime(to, at + lasts)
}

/** Attacco rapido e coda che si spegne, senza scatti udibili. */
function fading(context: BaseAudioContext, { at, lasts, peak }: Burst): GainNode {
  const gain = context.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.03, lasts / 5))
  gain.gain.exponentialRampToValueAtTime(0.0001, at + lasts)
  return gain
}

const buffers = new WeakMap<BaseAudioContext, AudioBuffer>()

function whiteNoise(context: BaseAudioContext): AudioBuffer {
  const ready = buffers.get(context)
  if (ready) return ready
  const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  buffers.set(context, buffer)
  return buffer
}
