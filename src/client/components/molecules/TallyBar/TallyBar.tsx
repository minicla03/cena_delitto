import css from './TallyBar.module.css'

interface Props {
  label: string
  votes: number
  /** Il numero di voti che riempie la barra. */
  max: number
}

export function TallyBar({ label, votes, max }: Props) {
  return (
    <div className={css.row}>
      <span>{label}</span>
      <strong>{votes === 1 ? '1 voto' : `${votes} voti`}</strong>
      <span className={css.track}>
        <span className={css.fill} style={{ width: `${max > 0 ? (votes / max) * 100 : 0}%` }} />
      </span>
    </div>
  )
}
