import css from './ConnectionBanner.module.css'

export function ConnectionBanner({ offline }: { offline: boolean }) {
  return (
    <div role="status">
      {offline && <p className={css.banner}>Collegamento perso. Sto riprovando da solo…</p>}
    </div>
  )
}
