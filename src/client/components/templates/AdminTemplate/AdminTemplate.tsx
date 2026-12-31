import type { ReactNode } from 'react'
import css from './AdminTemplate.module.css'

interface Props {
  nav: ReactNode
  /** Ciò che richiede una decisione subito, visibile in ogni sezione. */
  alert: ReactNode
  children: ReactNode
}

export function AdminTemplate({ nav, alert, children }: Props) {
  return (
    <div className={css.page}>
      <div className={css.alert}>{alert}</div>
      <main className={css.main}>{children}</main>
      <div className={css.nav}>{nav}</div>
    </div>
  )
}
