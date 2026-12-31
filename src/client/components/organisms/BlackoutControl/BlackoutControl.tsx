import { useState } from 'react'
import type { Command } from '../../../../shared/protocol'
import { LIMITS } from '../../../../shared/story'
import { useStoredText } from '../../../hooks/useStoredText'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { Heading } from '../../atoms/Heading/Heading'
import { TextArea } from '../../atoms/TextArea/TextArea'
import { ConfirmDialog } from '../../molecules/ConfirmDialog/ConfirmDialog'
import { ErrorText } from '../../molecules/ErrorText/ErrorText'
import stack from '../stack.module.css'
import css from './BlackoutControl.module.css'

interface Props {
  code: string
  /** La frase mostrata adesso, o null a luci accese. */
  text: string | null
  onCommand(command: Command): Promise<void>
}

/** Il colpo di scena: tutti i telefoni al buio, con un tuono e una frase. */
export function BlackoutControl({ code, text, onCommand }: Props) {
  const { run, busy, error } = useSubmit(onCommand)
  const [draft, setDraft] = useStoredText(`cena:colpo:${code}`, 'Le luci si spengono. Qualcuno grida.')
  const [asking, setAsking] = useState(false)

  if (text !== null)
    return (
      <section className={css.dark} aria-label="Colpo di scena">
        <Heading size="small">Le luci sono spente</Heading>
        {text && <p>«{text}»</p>}
        <p className={stack.muted}>Puoi cambiare atto o sbloccare indizi: li troveranno quando torna la luce. Dopo 3 minuti si riaccendono da sole.</p>
        <ErrorText>{error}</ErrorText>
        <Button disabled={busy} onClick={() => void run({ type: 'blackout.end' })}>Riaccendi le luci</Button>
      </section>
    )

  const start = () => {
    setAsking(false)
    void run({ type: 'blackout.start', text: draft })
  }

  return (
    <section className={stack.stack} aria-label="Colpo di scena">
      <Heading size="small">Colpo di scena</Heading>
      <TextArea label="Frase sullo schermo nero" value={draft} onChange={setDraft} maxLength={LIMITS.blackoutText} rows={2} />
      <ErrorText>{error}</ErrorText>
      <Button look="outline" disabled={busy} onClick={() => setAsking(true)}>Spegni le luci</Button>
      {asking && (
        <ConfirmDialog title="Spegnere le luci?" confirmLabel="Spegni" onConfirm={start} onCancel={() => setAsking(false)}>
          <p>Su tutti i telefoni arrivano un lampo, un tuono e lo schermo nero, finché non riaccendi.</p>
        </ConfirmDialog>
      )}
    </section>
  )
}
