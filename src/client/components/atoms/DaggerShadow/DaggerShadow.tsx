import css from './DaggerShadow.module.css'

/** Ombra sul muro: un braccio alzato che impugna un pugnale. */
export function DaggerShadow() {
  return (
    <svg className={css.shadow} viewBox="0 0 390 380" aria-hidden="true">
      <path d="M262 84C300 70 340 40 420 6L1600-420V230L420 156c-50-6-96-2-150-2z" />
      <path d="M318 40l34-20 22 142-42-4z" />
      <g transform="translate(236 116) rotate(20)">
        <circle cy="-64" r="10" />
        <path d="M-7-60H7V46H-7z" />
        <path d="M-40 40c12 6 68 6 80 0l3 11c-14 7-72 7-86 0z" />
        <path d="M-14 53h28l-3 104c-1 34-6 58-11 78-5-20-10-44-11-78z" />
        <path d="M-24-42C-8-54 24-54 36-40c10 14 12 56 2 74-12 12-46 12-58 2z" />
        <circle cx="-24" cy="-30" r="13" />
        <circle cx="-29" cy="-10" r="13.5" />
        <circle cx="-28" cy="10" r="13" />
        <circle cx="-22" cy="28" r="12" />
        <ellipse cx="0" cy="-45" rx="25" ry="11" transform="rotate(-8)" />
      </g>
    </svg>
  )
}
