/** Quanto un giocatore sospetta di un personaggio, secondo lui. */
export const MARKS = ['innocent', 'doubt', 'suspect'] as const
export type Mark = (typeof MARKS)[number]

export interface Note {
  text: string
  mark: Mark | null
}

export const EMPTY_NOTE: Note = { text: '', mark: null }

/** Solo ciò che cambia: testo e sospetto si salvano ciascuno per conto proprio. */
export type NoteChange = { text?: string | undefined; mark?: Mark | null | undefined }

/** Taccuino privato: personaggio → appunto. */
export type Notebook = Record<string, Note>

export function changeNote(note: Note = EMPTY_NOTE, { text = note.text, mark = note.mark }: NoteChange): Note {
  return { text, mark }
}

/** La pagina delle ipotesi, che non riguarda un personaggio: nessun personaggio ha un id vuoto. */
export const FREE_PAGE = ''
