import { useState, type FormEvent } from 'react'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { TextField } from '../../atoms/TextField/TextField'
import css from '../forms.module.css'

interface Props {
  submitLabel: string
  onSubmit(password: string): Promise<void>
}

export function OrganizerForm({ submitLabel, onSubmit }: Props) {
  const [password, setPassword] = useState('')
  const { run, busy, error } = useSubmit(onSubmit)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (password) void run(password)
  }

  return (
    <form onSubmit={submit} className={css.form}>
      <TextField
        label="Password organizzatore"
        type="password"
        value={password}
        onChange={setPassword}
        error={error}
        autoComplete="current-password"
      />
      <Button type="submit" disabled={busy}>{submitLabel}</Button>
    </form>
  )
}
