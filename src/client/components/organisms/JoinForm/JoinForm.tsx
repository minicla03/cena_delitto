import { useState, type FormEvent } from 'react'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { TextField } from '../../atoms/TextField/TextField'
import css from '../forms.module.css'

export function JoinForm({ onJoin }: { onJoin(name: string): Promise<void> }) {
  const [name, setName] = useState('')
  const { run, busy, error } = useSubmit(onJoin)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (name.trim()) void run(name.trim())
  }

  return (
    <form onSubmit={submit} className={css.form}>
      <TextField label="Il tuo nome" value={name} onChange={setName} error={error} maxLength={40} autoComplete="given-name" />
      <Button type="submit" disabled={busy}>Entra</Button>
    </form>
  )
}
