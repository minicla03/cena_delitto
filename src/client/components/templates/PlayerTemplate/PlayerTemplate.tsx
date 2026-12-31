import type { ReactNode } from 'react'
import css from './PlayerTemplate.module.css'

interface Props {
  children: ReactNode
  /** Azione sempre raggiungibile, sopra la barra. */
  action: ReactNode
  nav: ReactNode
  /** Una votazione o un'accusa che copre tutto. */
  overlay: ReactNode
}

export function PlayerTemplate({ children, action, nav, overlay }: Props) {
  return (
    <>
      <div className={css.page} inert={Boolean(overlay)}>
        <main className={css.main}>{children}</main>
        <div className={css.dock}>
          <div className={css.action}>{action}</div>
          {nav}
        </div>
      </div>
      {overlay}
    </>
  )
}
