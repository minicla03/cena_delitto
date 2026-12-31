import { Badge } from '../../atoms/Badge/Badge'
import css from './TabBar.module.css'

interface Props<T extends string> {
  label: string
  tabs: { id: T; label: string; count?: number }[]
  current: T
  onSelect(id: T): void
}

export function TabBar<T extends string>({ label, tabs, current, onSelect }: Props<T>) {
  return (
    <nav aria-label={label} className={css.bar}>
      {tabs.map((tab) => (
        <button key={tab.id} type="button" aria-current={tab.id === current ? 'page' : undefined} onClick={() => onSelect(tab.id)}>
          <span>
            {tab.label}
            {tab.count ? <> <Badge>{tab.count}</Badge></> : null}
          </span>
        </button>
      ))}
    </nav>
  )
}
