import css from './Candle.module.css'

const BASE = 104
const FULL = 52

/** Candela che si consuma: `fraction` va da 1 (intera) a 0 (spenta). */
export function Candle({ fraction }: { fraction: number }) {
  const left = Math.min(1, Math.max(0, fraction))
  const height = FULL * left
  const top = BASE - height
  return (
    <svg className={css.candle} viewBox="0 0 90 120" aria-hidden="true">
      {left > 0 && (
        <g transform={`translate(0 ${top - 52})`}>
          <path className={css.flame} d="M45 6c9 14 12 20 12 27a12 12 0 0 1-24 0c0-7 3-13 12-27z" fill="var(--flame)" />
          <path d="M45 20c4 7 6 10 6 14a6 6 0 0 1-12 0c0-4 2-7 6-14z" fill="#fff3cf" />
          <path d="M45 40v13" stroke="var(--ink)" strokeWidth="2.5" />
        </g>
      )}
      <rect data-part="wax" x="29" y={top} width="32" height={height} rx={Math.min(3, height / 2)} fill="var(--ivory)" />
      <rect x="52" y={top} width="9" height={height / 2} rx={Math.min(4, height / 4)} fill="#cbbb99" />
      <path d="M12 103h66c-3 11-16 14-33 14s-30-3-33-14z" fill="var(--brass)" />
    </svg>
  )
}
