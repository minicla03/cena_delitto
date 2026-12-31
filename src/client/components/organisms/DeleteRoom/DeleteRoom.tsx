import { useState } from 'react'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { Heading } from '../../atoms/Heading/Heading'
import { TextField } from '../../atoms/TextField/TextField'
import stack from '../stack.module.css'

interface Props {
  code: string
  onDelete(): Promise<void>
}

export function DeleteRoom({ code, onDelete }: Props) {
  const [typed, setTyped] = useState('')
  const { run, busy, error } = useSubmit(onDelete)
  return (
    <section className={stack.stack}>
      <Heading size="small">Elimina la stanza</Heading>
      <p className={stack.muted}>Cancella storia, giocatori e appunti, per sempre.</p>
      <TextField label={`Scrivi ${code} per confermare`} value={typed} onChange={setTyped} error={error} autoComplete="off" />
      <Button look="danger" disabled={busy || typed.trim().toUpperCase() !== code} onClick={() => void run()}>Elimina la stanza</Button>
    </section>
  )
}
