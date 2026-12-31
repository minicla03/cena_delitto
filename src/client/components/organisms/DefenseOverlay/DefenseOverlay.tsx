import { TimedHeader } from '../../molecules/TimedHeader/TimedHeader'

interface Props {
  characterName: string
  /** Vero sul telefono di chi si deve difendere. */
  mine: boolean
  endsAt: number | null
  duration: number
  clockOffset: number
}

export function DefenseOverlay({ characterName, mine, endsAt, duration, clockOffset }: Props) {
  const title = mine ? 'Tocca a te: difenditi' : `Si difende ${characterName}`
  return (
    <TimedHeader title={title} endsAt={endsAt} duration={duration} clockOffset={clockOffset}>
      <p>{messageOf(mine, endsAt !== null)}</p>
    </TimedHeader>
  )
}

function messageOf(mine: boolean, started: boolean): string {
  if (!started) return 'Il regista sta per dare il via'
  return mine ? 'Convinci il tavolo prima che la candela si spenga.' : 'Ascoltate: poi si riprende a indagare.'
}
