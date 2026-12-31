import css from './BlackoutOverlay.module.css'

/** Un lampo, il buio, poi la frase. */
export function BlackoutOverlay({ text }: { text: string }) {
  return (
    <div className={css.scene}>
      <div className={css.flash} />
      <p className={css.text}>{text}</p>
    </div>
  )
}
