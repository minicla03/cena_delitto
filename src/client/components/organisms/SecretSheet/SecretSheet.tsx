import { useEffect, useState } from 'react'
import type { Sheet } from '../../../../shared/views'
import { Button } from '../../atoms/Button/Button'
import { Heading } from '../../atoms/Heading/Heading'
import { Paper } from '../../atoms/Paper/Paper'
import { Prose } from '../../atoms/Prose/Prose'
import { WaxSeal } from '../../atoms/WaxSeal/WaxSeal'
import stack from '../stack.module.css'
import css from './SecretSheet.module.css'

interface Props {
  playerName: string
  sheet: Sheet | null
  /** Il sigillo si è appena rotto. */
  onOpen?(): void
}

/** La scheda segreta: parte sigillata e si richiude da sola se si mette via il telefono. */
export function SecretSheet({ playerName, sheet, onOpen }: Props) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') setOpen(false)
    }
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [])

  if (!sheet)
    return (
      <div className={stack.stack}>
        <Heading level={1} size="large">Il tuo personaggio</Heading>
        <p className={stack.muted}>Il regista non ti ha ancora assegnato un personaggio. Comparirà qui, in una busta chiusa.</p>
      </div>
    )

  const breakSeal = () => {
    setOpen(true)
    onOpen?.()
  }

  if (!open)
    return (
      <div className={stack.stack}>
        <Heading level={1} size="large">Il tuo personaggio</Heading>
        <p className={stack.muted}>Aprilo lontano da sguardi curiosi.</p>
        {/* Si apre anche toccando la busta; per tastiera e lettori di schermo c'è il pulsante. */}
        <div className={css.envelope} onClick={breakSeal}>
          <svg className={css.folds} viewBox="0 0 342 400" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 0l171 205L342 0z" fill="#e2d4b4" />
            <path d="M0 0l171 205L342 0" fill="none" stroke="var(--paper-line)" strokeWidth="1.5" />
            <path d="M0 400l130-245M342 400L212 155" stroke="#cfc09c" strokeWidth="1.5" />
          </svg>
          <div className={css.seal}><WaxSeal size={120} /></div>
          <div className={css.address}>
            <p className={css.name}>{sheet.name || 'Senza nome'}</p>
            <p>per {playerName}, strettamente personale</p>
          </div>
        </div>
        <Button onClick={breakSeal}>Rompi il sigillo</Button>
      </div>
    )

  const sections = [
    ['Cosa nascondi', sheet.secrets],
    ['Il tuo obiettivo', sheet.goal],
    ['Costume', sheet.costume],
  ] as const

  return (
    <div className={stack.stack}>
      <Paper as="article">
        <p>Tu sei</p>
        <Heading level={1} size="large">{sheet.name || 'Senza nome'}</Heading>
        {sheet.publicInfo && <Prose>{sheet.publicInfo}</Prose>}
        <hr className={css.rule} />
        <div className={stack.stack}>
          {sections.map(([title, text]) =>
            text ? (
              <section key={title}>
                <Heading size="small" onPaper>{title}</Heading>
                <Prose>{text}</Prose>
              </section>
            ) : null,
          )}
        </div>
      </Paper>
      <Button look="link" onClick={() => setOpen(false)}>Copri la scheda</Button>
    </div>
  )
}
