import { useCallback, useEffect, useRef, useState } from 'react'

const SAVE_AFTER_MS = 600
const RETRY_AFTER_MS = 3000

export type DraftStatus = 'saved' | 'saving' | 'error'

export interface Draft<T> {
  value: T
  change(value: T): void
  /** Salva subito ciò che è in attesa. */
  flush(): void
  /** Butta la bozza, per esempio prima di eliminare l'elemento. */
  discard(): void
  status: DraftStatus
}

/**
 * Campo che si salva da solo. Finché c'è una bozza non salvata, gli aggiornamenti
 * in arrivo non la toccano; quando è salvata, il campo torna a seguire `remote`.
 */
export function useDraft<T>(remote: T, save: (value: T) => Promise<void>): Draft<T> {
  const [draft, setDraft] = useState<{ value: T } | null>(null)
  const [status, setStatus] = useState<DraftStatus>('saved')
  const waiting = useRef<{ value: T } | null>(null)
  const saving = useRef(false)
  /** Qualcuno ha chiesto di salvare subito mentre un salvataggio era in corso. */
  const urgent = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const latestSave = useRef(save)

  useEffect(() => {
    latestSave.current = save
  }, [save])

  const attempt = useCallback(async function attempt(): Promise<void> {
    clearTimeout(timer.current)
    const sent = waiting.current
    if (!sent || saving.current) return
    saving.current = true
    let retryIn = 0
    try {
      await latestSave.current(sent.value)
      if (!waiting.current || waiting.current === sent) {
        waiting.current = null
        setDraft(null)
        setStatus('saved')
      } else {
        retryIn = urgent.current ? 0 : SAVE_AFTER_MS
      }
    } catch {
      retryIn = RETRY_AFTER_MS
      setStatus('error')
    }
    saving.current = false
    urgent.current = false
    if (waiting.current) {
      clearTimeout(timer.current)
      timer.current = setTimeout(() => void attempt(), retryIn)
    }
  }, [])

  const change = useCallback(
    (value: T) => {
      const next = { value }
      waiting.current = next
      setDraft(next)
      setStatus('saving')
      clearTimeout(timer.current)
      timer.current = setTimeout(() => void attempt(), SAVE_AFTER_MS)
    },
    [attempt],
  )

  const flush = useCallback(() => {
    urgent.current = saving.current
    void attempt()
  }, [attempt])

  const discard = useCallback(() => {
    clearTimeout(timer.current)
    waiting.current = null
  }, [])

  // Chi cambia sezione o blocca il telefono non deve perdere le ultime parole.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    document.addEventListener('visibilitychange', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      flush()
    }
  }, [flush])

  return { value: draft ? draft.value : remote, change, flush, discard, status }
}
