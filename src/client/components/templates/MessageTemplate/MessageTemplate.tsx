import type { ReactNode } from 'react'
import { Heading } from '../../atoms/Heading/Heading'
import css from './MessageTemplate.module.css'

/** Attese e congedi: una frase al centro dello schermo. */
export function MessageTemplate({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <main className={css.page}>
      <Heading level={1}>{title}</Heading>
      {children}
    </main>
  )
}
