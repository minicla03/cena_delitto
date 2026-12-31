import { useEffect, useState, type FormEvent } from 'react'
import type { Accusation } from '../../../../shared/story'
import type { PlayerActivity, PublicCharacter } from '../../../../shared/views'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { TextArea } from '../../atoms/TextArea/TextArea'
import { ChoiceList } from '../../molecules/ChoiceList/ChoiceList'
import { ErrorText } from '../../molecules/ErrorText/ErrorText'
import { TimedHeader } from '../../molecules/TimedHeader/TimedHeader'
import { suspectOptions } from '../suspect-options'
import stack from '../stack.module.css'

interface Props {
  activity: Extract<PlayerActivity, { kind: 'accusation' }>
  characters: PublicCharacter[]
  myCharacterId: string | null
  clockOffset: number
  onSubmit(accusation: Accusation): Promise<void>
}

const SAVE_AFTER_MS = 600

export function AccusationOverlay({ activity, characters, myCharacterId, clockOffset, onSubmit }: Props) {
  const { mine } = activity
  const [form, setForm] = useState({
    characterId: mine?.characterId ?? null,
    motive: mine?.motive ?? '',
    weapon: mine?.weapon ?? '',
  })
  const [unsaved, setUnsaved] = useState(false)
  const [editing, setEditing] = useState(!mine?.confirmed)
  const { run, busy, error } = useSubmit(onSubmit)
  const { characterId, motive, weapon } = form

  // La bozza parte da sola: se il tempo scade prima della conferma, l'accusa vale lo stesso.
  useEffect(() => {
    if (!unsaved || characterId === null) return
    const timer = setTimeout(() => {
      onSubmit({ characterId, motive, weapon, confirmed: false }).then(
        () => setUnsaved(false),
        () => undefined,
      )
    }, SAVE_AFTER_MS)
    return () => clearTimeout(timer)
  }, [unsaved, characterId, motive, weapon, onSubmit])

  const change = (changes: Partial<typeof form>) => {
    setForm({ ...form, ...changes })
    setUnsaved(true)
  }

  const confirm = (event: FormEvent) => {
    event.preventDefault()
    if (characterId === null) return
    setUnsaved(false)
    setEditing(false)
    void run({ characterId, motive, weapon, confirmed: true })
  }

  const reopen = () => {
    setEditing(true)
    setUnsaved(true)
  }

  const header = (
    <TimedHeader title="L’accusa finale" endsAt={activity.endsAt} duration={activity.duration} clockOffset={clockOffset}>
      <p>Chi è il colpevole?</p>
    </TimedHeader>
  )

  if (myCharacterId === null)
    return (
      <div className={stack.stack}>
        {header}
        <p>Stai assistendo all’accusa finale</p>
      </div>
    )

  const accused = characters.find((character) => character.id === characterId)?.name

  if (!editing && !error)
    return (
      <div className={stack.stack}>
        {header}
        <div>
          <p><strong>{busy ? 'Invio in corso…' : 'Accusa confermata'}</strong></p>
          <p>Hai accusato {accused}. Aspettiamo gli altri.</p>
        </div>
        <Button look="onWaxOutline" onClick={reopen}>Cambia</Button>
      </div>
    )

  return (
    <form className={stack.stack} onSubmit={confirm}>
      {header}
      <ChoiceList
        legend="Chi è il colpevole?"
        onWax
        options={suspectOptions(characters, myCharacterId)}
        value={characterId}
        onChange={(id) => change({ characterId: id })}
      />
      <TextArea label="Movente" value={motive} onChange={(text) => change({ motive: text })} maxLength={10_000} placeholder="Facoltativo" />
      <TextArea label="Arma" value={weapon} onChange={(text) => change({ weapon: text })} maxLength={10_000} placeholder="Facoltativa" />
      <ErrorText>{error}</ErrorText>
      <Button type="submit" look="onWax" disabled={characterId === null}>Conferma</Button>
    </form>
  )
}
