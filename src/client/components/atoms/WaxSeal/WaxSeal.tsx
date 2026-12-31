/** Sigillo di ceralacca con il corvo. */
const BLOB =
  'M66 8c22-9 34 5 47 12 16 8 14 25 17 40 4 18-6 27-13 40-8 15-26 15-42 20-19 6-32-5-46-13C13 99 10 84 7 68 3 49 12 38 20 25 29 11 48 15 66 8z'

export function WaxSeal({ size = 136 }: { size?: number }) {
  return (
    <svg viewBox="0 0 142 138" width={size} height={size} aria-hidden="true">
      <path d={BLOB} fill="var(--wax-shadow)" transform="translate(3 6)" />
      <path d={BLOB} fill="var(--wax)" />
      <circle cx="68" cy="64" r="39" fill="var(--wax-deep)" stroke="#c4473c" strokeWidth="2" />
      <path d="M50 78c-2-18 6-32 20-33 9 0 14 5 15 12l10 4-10 3c-1 10-8 17-17 18l-4 8-3-7z" fill="#c9554a" />
      <circle cx="76" cy="55" r="2.5" fill="var(--wax-shadow)" />
    </svg>
  )
}
