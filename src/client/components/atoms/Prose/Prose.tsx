import css from './Prose.module.css'

/** Testo scritto dall'admin o dai giocatori: alla lettera, con gli a capo, mai come HTML. */
export function Prose({ children }: { children: string }) {
  return <p className={css.prose}>{children}</p>
}
