import { useEffect, useRef, type ReactNode } from 'react'
import css from './OverlayTemplate.module.css'

interface Props {
  /** Nome della schermata, per i lettori di schermo. */
  label: string
  tone: 'wax' | 'night' | 'black' | 'stage'
  children: ReactNode
}

/** Copre tutto il telefono: quando compare, sta succedendo qualcosa. */
export function OverlayTemplate({ label, tone, children }: Props) {
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => panel.current?.focus(), [])
  return (
    <div ref={panel} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} className={`${css.overlay} ${css[tone]}`}>
      <div className={css.content}>{children}</div>
    </div>
  )
}
