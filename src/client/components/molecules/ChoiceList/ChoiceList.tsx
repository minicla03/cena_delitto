import { useId } from 'react'
import css from './ChoiceList.module.css'

interface Props {
  /** Nome del gruppo per chi usa un lettore di schermo. */
  legend: string
  options: { value: string; label: string; hint?: string }[]
  value: string | null
  onChange(value: string): void
  /** Su sfondo rosso, per voto e accusa. */
  onWax?: boolean
}

export function ChoiceList({ legend, options, value, onChange, onWax = false }: Props) {
  const name = useId()
  return (
    <div role="radiogroup" aria-label={legend} className={`${css.list} ${onWax ? css.onWax : ''}`}>
      {options.map((option) => (
        <label key={option.value} className={css.option}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          <span>
            {option.label}
            {option.hint && <small className={css.hint}>{option.hint}</small>}
          </span>
        </label>
      ))}
    </div>
  )
}
