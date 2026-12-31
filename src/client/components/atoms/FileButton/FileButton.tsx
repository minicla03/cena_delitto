import css from './FileButton.module.css'

interface Props {
  label: string
  accept: string
  onPick(file: File): void
}

/** Pulsante che apre la scelta di un file. */
export function FileButton({ label, accept, onPick }: Props) {
  return (
    <label className={css.button}>
      {label}
      <input
        type="file"
        accept={accept}
        className="sr-only"
        onChange={({ target }) => {
          const file = target.files?.[0]
          // Azzerato perché scegliere di nuovo lo stesso file, magari corretto, faccia effetto.
          target.value = ''
          if (file) onPick(file)
        }}
      />
    </label>
  )
}
