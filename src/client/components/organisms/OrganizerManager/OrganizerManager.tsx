import { useState, type FormEvent } from 'react'
import { ORGANIZER_LIMITS, type Organizer, type OrganizerChange } from '../../../../shared/organizers'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { Heading } from '../../atoms/Heading/Heading'
import { TextField } from '../../atoms/TextField/TextField'
import { ConfirmDialog } from '../../molecules/ConfirmDialog/ConfirmDialog'
import { ErrorText } from '../../molecules/ErrorText/ErrorText'
import forms from '../forms.module.css'
import stack from '../stack.module.css'
import css from './OrganizerManager.module.css'

interface Props {
  organizers: Organizer[]
  onChange(change: OrganizerChange): Promise<void>
}

export function OrganizerManager({ organizers, onChange }: Props) {
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [saved, setSaved] = useState<string | null>(null)
  const [removing, setRemoving] = useState<Organizer | null>(null)
  const ready = name.trim() !== '' && password.length >= ORGANIZER_LIMITS.minPassword

  const { run, busy, error } = useSubmit(async (change: OrganizerChange) => {
    setSaved(null)
    await onChange(change)
    if (change.type === 'remove') return
    setSaved(change.name)
    setName('')
    setPassword('')
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (ready) void run({ type: 'save', name: name.trim(), password })
  }

  return (
    <div className={stack.sections}>
      <section className={stack.stack}>
        <Heading size="small">Chi può organizzare</Heading>
        {organizers.length === 0 && <p className={stack.muted}>Per ora organizzi solo tu.</p>}
        <ul className={stack.tight}>
          {organizers.map((organizer) => (
            <li key={organizer.id} className={css.organizer}>
              <strong>{organizer.name}</strong>
              <Button look="danger" small disabled={busy} aria-label={`Togli ${organizer.name}`} onClick={() => setRemoving(organizer)}>
                Togli
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <form onSubmit={submit} className={forms.form}>
        <Heading size="small">Aggiungi un organizzatore</Heading>
        <TextField label="Nome" value={name} onChange={setName} maxLength={ORGANIZER_LIMITS.name} autoComplete="off" hint="Se scrivi un nome che c’è già, ne cambi la password." />
        <TextField
          label="La sua password"
          value={password}
          onChange={setPassword}
          maxLength={ORGANIZER_LIMITS.maxPassword}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          hint={`Almeno ${ORGANIZER_LIMITS.minPassword} caratteri, diversa dalla tua. Segnatela: dopo non si può più rileggere.`}
        />
        <ErrorText>{error}</ErrorText>
        <Button type="submit" disabled={busy || !ready}>Salva</Button>
        <p role="status">{saved && `Fatto: ${saved} può creare le sue stanze.`}</p>
      </form>

      {removing && (
        <ConfirmDialog
          title={`Togliere ${removing.name}?`}
          confirmLabel="Togli"
          onConfirm={() => {
            setRemoving(null)
            void run({ type: 'remove', id: removing.id })
          }}
          onCancel={() => setRemoving(null)}
        >
          <p>La sua password non varrà più. Le stanze che ha creato restano: puoi aprirle tu con il codice e la tua password.</p>
        </ConfirmDialog>
      )}
    </div>
  )
}
