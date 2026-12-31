import type { ReactNode } from 'react'
import { Heading } from '../../atoms/Heading/Heading'
import { Countdown } from '../Countdown/Countdown'
import css from './TimedHeader.module.css'

interface Props {
  title: string
  /** Null quando il tempo non è ancora partito. */
  endsAt: number | null
  duration: number
  clockOffset: number
  children?: ReactNode
}

export function TimedHeader({ title, endsAt, duration, clockOffset, children }: Props) {
  return (
    <header className={css.header}>
      <div className={css.text}>
        <Heading level={1} size="large">{title}</Heading>
        {children}
      </div>
      {endsAt !== null && <Countdown endsAt={endsAt} duration={duration} clockOffset={clockOffset} />}
    </header>
  )
}
