export type Sound = 'opening' | 'thunder' | 'seal' | 'clue' | 'tick' | 'curtain' | 'knocks'

/** Suoni costruiti al momento: niente file da scaricare. Restituisce come zittirli. */
export function synthesize(context: BaseAudioContext, sound: Sound): () => void {
  const output = context.createDynamicsCompressor()
  const volume = context.createGain()
  output.connect(volume).connect(context.destination)
  RECIPES[sound](context, output, context.currentTime + 0.02)
  return () => volume.gain.setTargetAtTime(0, context.currentTime, 0.06)
}

type Recipe = (context: BaseAudioContext, output: AudioNode, at: number) => void

const RECIPES: Record<Sound, Recipe> = {
  /** Segue i tempi di `SplashTemplate.module.css`: fiammifero, tensione, e la lama quando l'ombra scatta. */
  opening(context, output, at) {
    noise(context, output, { at: at + 0.3, lasts: 0.35, peak: 1, filter: 'bandpass', from: 2600, to: 5200 })
    noise(context, output, { at: at + 0.55, lasts: 0.9, peak: 0.9, filter: 'lowpass', from: 1600, to: 260 })
    for (const from of [55, 58.3, 82.5]) tone(context, output, { at: at + 0.9, lasts: 2.9, peak: 0.2, rise: 2, from, to: from * 1.12 })
    // Gli altoparlanti dei telefoni non rendono i bassi: le stesse note, due ottave sopra.
    for (const from of [220, 233, 330]) tone(context, output, { at: at + 1, lasts: 2.7, peak: 0.07, rise: 1.9, from, to: from * 1.12 })
    for (const from of [622, 659, 740]) tone(context, output, { at: at + 1.9, lasts: 1.6, peak: 0.05, rise: 1.1, from, to: from * 1.06 })
    const strike = at + 3
    noise(context, output, { at: strike, lasts: 0.4, peak: 0.4, filter: 'bandpass', from: 3500, to: 9000 })
    for (const [from, peak] of [[2093, 0.12], [3170, 0.1], [4730, 0.07]] as const) tone(context, output, { at: strike, lasts: 1.3, peak, from, to: from * 1.01 })
    tone(context, output, { at: strike + 0.1, lasts: 1.2, peak: 0.8, from: 95, to: 34 })
  },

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

  /** Velluto che scorre sugli anelli. */
  curtain(context, output, at) {
    noise(context, output, { at, lasts: 0.95, peak: 1, rise: 0.4, filter: 'bandpass', from: 500, to: 1500 })
    noise(context, output, { at, lasts: 0.9, peak: 0.25, rise: 0.5, filter: 'highpass', from: 4500, to: 6500 })
  },

  /** I tre colpi di bastone che a teatro annunciano l'inizio. */
  knocks(context, output, at) {
    for (const delay of [0.2, 0.7, 1.2]) {
      noise(context, output, { at: at + delay, lasts: 0.07, peak: 0.6, filter: 'bandpass', from: 900, to: 350 })
      tone(context, output, { at: at + delay, lasts: 0.4, peak: 0.8, from: 150, to: 62 })
      tone(context, output, { at: at + delay, lasts: 0.16, peak: 0.3, from: 420, to: 260 })
    }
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
  /** Secondi per arrivare al massimo; di norma quasi subito. */
  rise?: number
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
function fading(context: BaseAudioContext, { at, lasts, peak, rise = Math.min(0.03, lasts / 5) }: Burst): GainNode {
  const gain = context.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(peak, at + rise)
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
