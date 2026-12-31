import { useState } from 'react'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { ConfirmDialog } from '../ConfirmDialog/ConfirmDialog'
import { ErrorText } from '../ErrorText/ErrorText'

interface Props {
  label: string
  /** Ciò che sparirà, da nominare nella conferma. */
  name: string
  onRemove(): Promise<void>
}

export function RemoveButton({ label, name, onRemove }: Props) {
  const [asking, setAsking] = useState(false)
  const { run, busy, error } = useSubmit(onRemove)

  const confirm = () => {
    setAsking(false)
    void run()
  }

  return (
    <div>
      <ErrorText>{error}</ErrorText>
      <Button look="danger" small disabled={busy} onClick={() => setAsking(true)}>{label}</Button>
      {asking && (
        <ConfirmDialog title={`Eliminare «${name}»?`} confirmLabel="Elimina" onConfirm={confirm} onCancel={() => setAsking(false)}>
          <p>Non si può annullare.</p>
        </ConfirmDialog>
      )}
    </div>
  )
}
