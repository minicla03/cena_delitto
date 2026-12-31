import { useState, type FormEvent } from 'react'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { TextField } from '../../atoms/TextField/TextField'
import css from '../forms.module.css'

export function CodeForm({ onCode }: { onCode(code: string): Promise<void> }) {
  const [code, setCode] = useState('')
  const { run, busy, error } = useSubmit(onCode)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (code.length === 6) void run(code)
  }

  return (
    <form onSubmit={submit} className={`${css.form} ${css.code}`}>
      <TextField
        label="Codice della stanza"
        value={code}
        onChange={(value) => setCode(value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
        error={error}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
      />
      <Button type="submit" disabled={busy || code.length < 6}>Entra nella stanza</Button>
    </form>
  )
}
