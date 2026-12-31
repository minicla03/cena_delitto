import { FREE_PAGE, type Notebook } from '../../../../shared/notebook'
import type { PublicCharacter } from '../../../../shared/views'
import { Prose } from '../../atoms/Prose/Prose'
import { Disclosure } from '../../molecules/Disclosure/Disclosure'
import stack from '../stack.module.css'

interface Props {
  characters: PublicCharacter[]
  notes: Notebook
}

/** Gli appunti da rileggere quando il taccuino è coperto. Senza appunti non compare. */
export function NotebookRecap({ characters, notes }: Props) {
  const pages = [{ id: FREE_PAGE, name: 'Le tue ipotesi' }, ...characters].flatMap(({ id, name }) => {
    const text = notes[id]?.text.trim()
    return text ? [{ id, name: name || 'Senza nome', text }] : []
  })
  if (pages.length === 0) return null
  return (
    <Disclosure title="Rileggi il tuo taccuino">
      <div className={stack.stack}>
        {pages.map((page) => (
          <div key={page.id}>
            <strong>{page.name}</strong>
            <Prose>{page.text}</Prose>
          </div>
        ))}
      </div>
    </Disclosure>
  )
}
