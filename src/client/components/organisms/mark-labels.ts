import { MARKS, type Mark } from '../../../shared/notebook'

/** Parole uguali per lui e per lei. */
export const MARK_LABELS: Record<Mark, string> = { innocent: 'Innocente', doubt: 'In dubbio', suspect: 'Colpevole' }

export const MARK_OPTIONS = MARKS.map((value) => ({ value, label: MARK_LABELS[value] }))
