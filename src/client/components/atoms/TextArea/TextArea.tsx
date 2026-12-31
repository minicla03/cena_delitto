import { useId, type TextareaHTMLAttributes } from 'react'
import css from '../TextField/TextField.module.css'

interface Props extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  label: string
  value: string
  onChange(value: string): void
  hint?: string
  /** Senza riquadro, sulle righe di un `NotebookSheet`. */
  ruled?: boolean
}

export function TextArea({ label, value, onChange, hint, ruled = false, ...rest }: Props) {
  const id = useId()
  return (
    <div className={`${css.field} ${ruled ? css.ruled : ''}`}>
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={hint ? `${id}-hint` : undefined}
        {...rest}
      />
      {hint && <p id={`${id}-hint`} className={css.hint}>{hint}</p>}
    </div>
  )
}
