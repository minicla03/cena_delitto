import { useState } from 'react'
import type { Command } from '../../../../shared/protocol'
import type { RosterEntry } from '../../../../shared/views'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { Heading } from '../../atoms/Heading/Heading'
import { Select } from '../../atoms/Select/Select'
import { ConfirmDialog } from '../../molecules/ConfirmDialog/ConfirmDialog'
import { ErrorText } from '../../molecules/ErrorText/ErrorText'
import stack from '../stack.module.css'
import css from './RosterTable.module.css'

interface Props {
  players: RosterEntry[]
  characters: { id: string; name: string }[]
  onCommand(command: Command): Promise<void>
}

type Question =
  | { kind: 'swap'; player: RosterEntry; owner: RosterEntry; characterId: string }
  | { kind: 'remove'; player: RosterEntry }

export function RosterTable({ players, characters, onCommand }: Props) {
  const { run, busy, error } = useSubmit(onCommand)
  const [question, setQuestion] = useState<Question | null>(null)
  const ownerOf = (characterId: string) => players.find((player) => player.characterId === characterId)
  const nameOf = (characterId: string) => characters.find((character) => character.id === characterId)?.name || 'Senza nome'

  const assign = (player: RosterEntry, characterId: string | null) => {
    const owner = characterId === null ? undefined : ownerOf(characterId)
    if (characterId !== null && owner && owner.id !== player.id) setQuestion({ kind: 'swap', player, owner, characterId })
    else void run({ type: 'player.assign', playerId: player.id, characterId })
  }

  const confirm = (command: Command) => {
    setQuestion(null)
    void run(command)
  }

  return (
    <div className={stack.stack}>
      <Heading level={1}>Giocatori</Heading>
      {players.length === 0 && <p className={stack.muted}>Non è ancora entrato nessuno. Condividi il codice dalla sezione Stanza.</p>}
      <ErrorText>{error}</ErrorText>
      <ul className={stack.stack}>
        {players.map((player) => (
          <li key={player.id} className={css.player}>
            <div className={css.heading}>
              <strong>{player.name}</strong>
              <span className={player.online ? css.online : css.offline}>{player.online ? 'collegato' : 'non collegato'}</span>
            </div>
            <Select
              label={`Personaggio di ${player.name}`}
              value={player.characterId ?? ''}
              options={[
                { value: '', label: 'Nessun personaggio' },
                ...characters.map((character) => {
                  const owner = ownerOf(character.id)
                  const name = character.name || 'Senza nome'
                  return { value: character.id, label: owner && owner.id !== player.id ? `${name} (ora di ${owner.name})` : name }
                }),
              ]}
              onChange={(id) => assign(player, id || null)}
            />
            <div className={css.footer}>
              <p className={stack.muted}>Codice di rientro <strong className={css.code}>{player.rejoinCode}</strong></p>
              <Button look="danger" small disabled={busy} aria-label={`Rimuovi ${player.name}`} onClick={() => setQuestion({ kind: 'remove', player })}>
                Rimuovi
              </Button>
            </div>
          </li>
        ))}
      </ul>

      {question?.kind === 'swap' && (
        <ConfirmDialog
          title={`Spostare ${nameOf(question.characterId)}?`}
          confirmLabel={`Assegna a ${question.player.name}`}
          onConfirm={() => confirm({ type: 'player.assign', playerId: question.player.id, characterId: question.characterId })}
          onCancel={() => setQuestion(null)}
        >
          <p>{question.owner.name} resterà senza personaggio.</p>
        </ConfirmDialog>
      )}
      {question?.kind === 'remove' && (
        <ConfirmDialog
          title={`Togliere ${question.player.name} dalla stanza?`}
          confirmLabel="Rimuovi"
          onConfirm={() => confirm({ type: 'player.remove', playerId: question.player.id })}
          onCancel={() => setQuestion(null)}
        >
          <p>Il suo personaggio tornerà libero e i suoi appunti andranno persi.</p>
        </ConfirmDialog>
      )}
    </div>
  )
}
