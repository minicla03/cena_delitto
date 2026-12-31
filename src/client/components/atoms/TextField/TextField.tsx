import { useId, type InputHTMLAttributes } from 'react'
import css from './TextField.module.css'

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label: string
  value: string
  onChange(value: string): void
  hint?: string
  error?: string | null
}

export function TextField({ label, value, onChange, hint, error, ...rest }: Props) {
  const id = useId()
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')
  return (
    <div className={css.field}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={described || undefined}
        {...rest}
      />
      {hint && <p id={`${id}-hint`} className={css.hint}>{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className={css.error}>{error}</p>}
    </div>
  )
}
