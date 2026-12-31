import css from './Toggle.module.css'

interface Props {
  label: string
  checked: boolean
  onChange(checked: boolean): void
  /** `switch` per un'opzione da accendere, `checkbox` per una voce di un elenco. */
  look?: 'switch' | 'checkbox'
}

export function Toggle({ label, checked, onChange, look = 'switch' }: Props) {
  return (
    <label className={css.toggle}>
      <input
        type="checkbox"
        role={look === 'switch' ? 'switch' : undefined}
        className={css[look]}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </label>
  )
}
