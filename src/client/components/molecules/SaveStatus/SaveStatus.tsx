import css from './SaveStatus.module.css'

const TEXT = { saved: 'Salvato', saving: 'Salvataggio…', error: 'Non salvato, riprovo' } as const

export function SaveStatus({ status }: { status: keyof typeof TEXT }) {
  return (
    <p role="status" className={`${css.status} ${css[status]}`}>
      {TEXT[status]}
    </p>
  )
}
