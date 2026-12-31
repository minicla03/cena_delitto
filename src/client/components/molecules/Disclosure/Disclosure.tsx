import type { ReactNode } from 'react'
import css from './Disclosure.module.css'

interface Props {
  title: string
  hint?: string
  startOpen?: boolean
  children: ReactNode
}

export function Disclosure({ title, hint, startOpen = false, children }: Props) {
  return (
    <details className={css.disclosure} open={startOpen || undefined}>
      <summary>
        <span>{title}</span>
        {hint && <small>{hint}</small>}
      </summary>
      <div className={css.content}>{children}</div>
    </details>
  )
}
