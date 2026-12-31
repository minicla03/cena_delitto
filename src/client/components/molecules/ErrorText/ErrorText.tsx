import css from './ErrorText.module.css'

/** Errore di un'azione, annunciato appena compare. */
export function ErrorText({ children }: { children: string | null }) {
  return children ? <p role="alert" className={css.error}>{children}</p> : null
}
