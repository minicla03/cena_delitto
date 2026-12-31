import { useId } from 'react'
import css from '../TextField/TextField.module.css'

interface Props {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange(value: string): void
}

export function Select({ label, value, options, onChange }: Props) {
  const id = useId()
  return (
    <div className={css.field}>
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
