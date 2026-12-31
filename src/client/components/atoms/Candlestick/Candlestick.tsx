import css from './Candlestick.module.css'

/** Illustrazione dell'ingresso. Con `lighting` parte spenta e si accende. */
export function Candlestick({ lighting = false }: { lighting?: boolean }) {
  return (
    <svg className={`${css.art} ${lighting ? css.lighting : ''}`} viewBox="0 0 340 236" aria-hidden="true">
      <defs>
        <radialGradient id="candle-glow">
          <stop offset="0" stopColor="#f3c264" stopOpacity=".55" />
          <stop offset="1" stopColor="#f3c264" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="candle-wax" x2="1">
          <stop stopColor="var(--ivory-light)" />
          <stop offset="1" stopColor="#bba987" />
        </linearGradient>
      </defs>
      <circle className={css.glow} cx="170" cy="74" r="125" fill="url(#candle-glow)" />
      <g className={css.flame}>
        <path d="M170 28c16 24 21 35 21 46a21 21 0 0 1-42 0c0-11 5-22 21-46z" fill="var(--flame)" />
        <path d="M170 54c8 12 10 18 10 24a10 10 0 0 1-20 0c0-6 2-12 10-24z" fill="#fff3cf" />
      </g>
      <g className={css.body}>
        <path d="M170 88v16" stroke="var(--ink)" strokeWidth="3" />
        <path d="M144 106c8-7 44-7 52 0v106h-52z" fill="url(#candle-wax)" />
        <path d="M144 108c0 0-6 24 0 40 4 6 9 2 9-6v-30z" fill="var(--ivory-light)" />
        <path d="M184 110v44c0 9 11 9 12 0v-46z" fill="#a8977a" />
        <path d="M96 210h148c-4 20-30 26-74 26s-70-6-74-26z" fill="var(--brass)" />
        <path d="M96 210h148l-3 8H99z" fill="#f0cf85" />
        <path d="M243 214c26-14 40 12 18 18-10 3-20-1-26-5" fill="none" stroke="var(--brass)" strokeWidth="7" />
      </g>
    </svg>
  )
}
