import css from './SegmentedPicker.module.css'

interface Props<T extends string> {
  label: string
  options: { value: T; label: string }[]
  value: T | null
  onChange(value: T | null): void
}

/** Un tocco sceglie, un secondo tocco sulla stessa scelta la toglie. */
export function SegmentedPicker<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <div role="group" aria-label={label} className={css.picker}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value === value ? null : option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
