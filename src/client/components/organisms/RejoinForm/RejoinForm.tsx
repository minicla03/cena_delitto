import { useState, type FormEvent } from 'react'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { TextField } from '../../atoms/TextField/TextField'
import css from '../forms.module.css'

export function RejoinForm({ onRejoin }: { onRejoin(code: string): Promise<void> }) {
  const [code, setCode] = useState('')
  const { run, busy, error } = useSubmit(onRejoin)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (code.length === 6) void run(code)
  }

  return (
    <form onSubmit={submit} className={`${css.form} ${css.code}`}>
      <TextField
        label="Codice di rientro"
        hint="Sono 6 cifre. Se non le ricordi, chiedile al regista."
        value={code}
        onChange={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))}
        error={error}
        inputMode="numeric"
        autoComplete="off"
      />
      <Button type="submit" disabled={busy || code.length < 6}>Rientra</Button>
    </form>
  )
}
