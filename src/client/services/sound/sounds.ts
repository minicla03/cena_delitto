import { synthesize, type Sound } from './synth'

const OFF_KEY = 'cena:suoni-spenti'

/** Riproduce i suoni dell'app, se la persona li vuole e il browser li permette. */
export class Sounds {
  private context: AudioContext | null = null
  private on = !readOff()

  constructor(
    private readonly createContext: () => AudioContext | null,
    private readonly render: (context: AudioContext, sound: Sound) => () => void,
  ) {}

  get enabled(): boolean {
    return this.on
  }

  setEnabled(enabled: boolean): void {
    this.on = enabled
    try {
      if (enabled) localStorage.removeItem(OFF_KEY)
      else localStorage.setItem(OFF_KEY, '1')
    } catch {
      // Senza archivio varrà finché la pagina è aperta.
    }
  }

  /** Da chiamare a ogni tocco: i browser concedono l'audio solo allora, e lo sospendono a telefono bloccato. */
  async unlock(): Promise<void> {
    this.context ??= this.createContext()
    if (this.context && this.context.state !== 'running') await this.context.resume().catch(() => undefined)
  }

  /** Se l'audio non è concesso si perde: un tuono in ritardo sarebbe peggio di nessun tuono. */
  play(sound: Sound): () => void {
    return this.on && this.context?.state === 'running' ? this.render(this.context, sound) : () => undefined
  }

  /** Per un suono che risponde a un tocco, magari il primo: aspetta che il browser conceda l'audio. */
  playOnTouch(sound: Sound): () => void {
    let silenced = false
    let stop = () => {
      silenced = true
    }
    void this.unlock().then(() => {
      if (!silenced) stop = this.play(sound)
    })
    return () => stop()
  }
}

export const sounds = new Sounds(() => (typeof AudioContext === 'undefined' ? null : new AudioContext()), synthesize)

export function listenForTouches(): void {
  for (const type of ['pointerup', 'click', 'keydown']) window.addEventListener(type, () => void sounds.unlock(), { capture: true })
}

function readOff(): boolean {
  try {
    return localStorage.getItem(OFF_KEY) !== null
  } catch {
    return false
  }
}
