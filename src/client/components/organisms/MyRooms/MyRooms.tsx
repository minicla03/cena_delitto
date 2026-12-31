import { Button } from '../../atoms/Button/Button'
import { Heading } from '../../atoms/Heading/Heading'
import stack from '../stack.module.css'
import css from './MyRooms.module.css'

interface Props {
  /** `title` è null finché non si conosce. */
  rooms: { code: string; title: string | null }[]
  onOpen(code: string): void
}

/** Le stanze da cui si è usciti e che si possono riaprire. Senza stanze non compare. */
export function MyRooms({ rooms, onOpen }: Props) {
  if (rooms.length === 0) return null
  return (
    <section className={stack.stack}>
      <Heading size="small">Le tue stanze</Heading>
      <ul className={css.rooms}>
        {rooms.map(({ code, title }) => (
          <li key={code}>
            <Button look="outline" className={css.room} onClick={() => onOpen(code)}>
              <span>{title === null ? 'Stanza' : title || 'Senza titolo'}</span>{' '}
              <span className={css.code}>{code}</span>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
