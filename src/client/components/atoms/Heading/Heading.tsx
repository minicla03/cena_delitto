import type { ReactNode } from 'react'
import css from './Heading.module.css'

interface Props {
  level?: 1 | 2 | 3
  size?: 'large' | 'medium' | 'small'
  /** Tinta per i sottotitoli sui fogli avorio. */
  onPaper?: boolean
  id?: string
  children: ReactNode
}

export function Heading({ level = 2, size = 'medium', onPaper = false, id, children }: Props) {
  const Tag = `h${level}` as const
  return (
    <Tag id={id} className={`${css.heading} ${css[size]} ${onPaper ? css.onPaper : ''}`}>
      {children}
    </Tag>
  )
}
