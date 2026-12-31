import { useEffect, useEffectEvent, useState } from 'react'
import css from './ActCurtain.module.css'

/** Chiusura e riapertura durano quanto le animazioni di `ActCurtain.module.css`. */
const STAGES = {
  closing: { lasts: 900, cue: 'curtain' },
  closed: { lasts: 2600, cue: 'knocks' },
  opening: { lasts: 900, cue: 'curtain' },
} as const

interface Props {
  /** Il primo atto è 1. */
  number: number
  title: string
  onCue(sound: 'curtain' | 'knocks'): void
  /** Lo schermo è coperto: dietro si può cambiare scena. */
  onClosed(): void
  onDone(): void
}

/** Un sipario si chiude sullo schermo, annuncia l'atto e si riapre. A sipario chiuso, un tocco lo riapre subito. */
export function ActCurtain({ number, title, onCue, onClosed, onDone }: Props) {
  const [stage, setStage] = useState<keyof typeof STAGES>('closing')

  const begin = useEffectEvent(() => {
    onCue(STAGES[stage].cue)
    if (stage === 'closed') onClosed()
  })
  const finish = useEffectEvent(() => {
    if (stage === 'opening') onDone()
    else setStage(stage === 'closing' ? 'closed' : 'opening')
  })

  useEffect(() => {
    begin()
    const timer = setTimeout(() => finish(), STAGES[stage].lasts)
    return () => clearTimeout(timer)
  }, [stage])

  return (
    <div className={`${css.stage} ${css[stage]}`} onClick={() => stage === 'closed' && setStage('opening')}>
      <div className={css.left} />
      <div className={css.right} />
      <div className={css.announcement}>
        {!/^atto\b/i.test(title) && <p className={css.ordinal}>{ordinal(number)}</p>}
        {title && <p className={css.title}>{title}</p>}
      </div>
    </div>
  )
}

const ORDINALS = ['primo', 'secondo', 'terzo', 'quarto', 'quinto', 'sesto', 'settimo', 'ottavo', 'nono', 'decimo']

const ordinal = (number: number) => `Atto ${ORDINALS[number - 1] ?? number}`
