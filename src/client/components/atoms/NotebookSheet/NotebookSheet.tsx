import type { ReactNode } from 'react'
import css from './NotebookSheet.module.css'

/** Un foglio di taccuino a righe, con margine e spirale. Tra un figlio e l'altro resta una riga vuota. */
export function NotebookSheet({ children }: { children: ReactNode }) {
  return <div className={css.sheet}>{children}</div>
}
