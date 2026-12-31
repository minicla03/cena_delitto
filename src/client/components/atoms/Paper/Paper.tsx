import type { ReactNode } from 'react'
import css from './Paper.module.css'

interface Props {
  as?: 'div' | 'article' | 'section'
  tilt?: 'left' | 'right' | 'none'
  children: ReactNode
}

/** Un foglio avorio appoggiato sul tavolo. */
export function Paper({ as: Tag = 'div', tilt = 'none', children }: Props) {
  return <Tag className={`${css.paper} ${css[tilt]}`}>{children}</Tag>
}
