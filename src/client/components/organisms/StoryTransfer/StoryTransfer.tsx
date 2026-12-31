import { useState } from 'react'
import type { Story } from '../../../../shared/story'
import { parseStoryFile } from '../../../../shared/story-file'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { FileButton } from '../../atoms/FileButton/FileButton'
import { Heading } from '../../atoms/Heading/Heading'
import { ConfirmDialog } from '../../molecules/ConfirmDialog/ConfirmDialog'
import { ErrorText } from '../../molecules/ErrorText/ErrorText'
import stack from '../stack.module.css'

interface Props {
  /** A serata iniziata la storia non si può più sostituire. */
  canImport: boolean
  onExport(): void
  onImport(story: Story): Promise<void>
}

export function StoryTransfer({ canImport, onExport, onImport }: Props) {
  const [picked, setPicked] = useState<Story | null>(null)
  const [unreadable, setUnreadable] = useState(false)
  const { run, error } = useSubmit(onImport)

  const read = async (file: File) => {
    const story = parseStoryFile(await file.text().catch(() => ''))
    setUnreadable(!story)
    setPicked(story)
  }

  const replace = (story: Story) => {
    setPicked(null)
    void run(story)
  }

  return (
    <section className={stack.stack}>
      <Heading size="small">Copia della storia</Heading>
      <p className={stack.muted}>Un file con tutta la storia, senza i giocatori. Serve come riserva o per un’altra serata.</p>
      <ErrorText>{unreadable ? 'Questo file non contiene una storia valida.' : error}</ErrorText>
      <div className={stack.bar}>
        <Button look="outline" onClick={onExport}>Scarica una copia</Button>
        {canImport && <FileButton label="Carica una storia" accept=".json,application/json" onPick={(file) => void read(file)} />}
      </div>
      {picked && (
        <ConfirmDialog title="Sostituire la storia?" confirmLabel="Sostituisci" onConfirm={() => replace(picked)} onCancel={() => setPicked(null)}>
          <p>«{picked.title || 'Senza titolo'}» prenderà il posto di tutto ciò che c’è ora. I personaggi andranno assegnati di nuovo.</p>
        </ConfirmDialog>
      )}
    </section>
  )
}
