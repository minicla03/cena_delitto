import type { ReactNode } from 'react'
import { Candlestick } from '../../atoms/Candlestick/Candlestick'
import { Heading } from '../../atoms/Heading/Heading'
import css from './EntryTemplate.module.css'

interface Props {
  title: string
  lead?: ReactNode
  children?: ReactNode
  footer?: ReactNode
}

/** Pagine d'ingresso: candela, titolo e una sola cosa da fare. */
export function EntryTemplate({ title, lead, children, footer }: Props) {
  return (
    <main className={css.page}>
      <Candlestick />
      <header className={css.header}>
        <Heading level={1} size="large">{title}</Heading>
        {lead && <p className={css.lead}>{lead}</p>}
      </header>
      {children}
      {footer && <footer className={css.footer}>{footer}</footer>}
    </main>
  )
}
