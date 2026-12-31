import type { Notebook } from '../../../shared/notebook'
import type { VoteResult } from '../../../shared/protocol'
import type { Accusation, Act } from '../../../shared/story'
import type { PlayerView } from '../../../shared/views'
import { AccusationOverlay } from '../../components/organisms/AccusationOverlay/AccusationOverlay'
import { ActCurtain } from '../../components/organisms/ActCurtain/ActCurtain'
import { AwaitingReveal } from '../../components/organisms/AwaitingReveal/AwaitingReveal'
import { BlackoutOverlay } from '../../components/organisms/BlackoutOverlay/BlackoutOverlay'
import { DefenseOverlay } from '../../components/organisms/DefenseOverlay/DefenseOverlay'
import { VoteOverlay } from '../../components/organisms/VoteOverlay/VoteOverlay'
import { VoteResultOverlay } from '../../components/organisms/VoteResultOverlay/VoteResultOverlay'
import { OverlayTemplate } from '../../components/templates/OverlayTemplate/OverlayTemplate'

interface Props {
  view: PlayerView
  clockOffset: number
  notes: Notebook
  /** L'ultimo risultato, se non è ancora stato visto. */
  unseenVote: VoteResult | null
  onVoteSeen(): void
  /** L'atto appena cominciato, finché non è stato annunciato. */
  newAct: Act | null
  /** Il sipario copre lo schermo. */
  onActClosed(): void
  onActSeen(): void
  onCue(sound: 'curtain' | 'knocks'): void
  onVote(characterId: string): Promise<void>
  onAccuse(accusation: Accusation): Promise<void>
}

/**
 * Sceglie cosa copre lo schermo. È una funzione e non un componente, perché chi la usa
 * deve sapere se non c'è nulla. Il risultato di un voto precede la difesa, finché il
 * tempo della difesa non parte. Il sipario di un nuovo atto aspetta che non ci sia altro.
 *
 * Voto e accusa hanno una chiave che cambia a ogni nuovo giro e a ogni cambio di personaggio:
 * un telefono rimasto fermo non deve mostrare una scelta che al server non risulta.
 */
export function PlayerOverlay(props: Props) {
  const { view, clockOffset, notes, unseenVote, onVoteSeen, newAct, onActClosed, onActSeen, onCue, onVote, onAccuse } = props
  const { activity, characters } = view
  const myCharacterId = view.me.sheet?.id ?? null

  if (view.blackout)
    return (
      <OverlayTemplate key={`blackout-${view.blackout.id}`} label="Le luci sono spente" tone="black">
        <BlackoutOverlay text={view.blackout.text} />
      </OverlayTemplate>
    )

  if (activity?.kind === 'vote')
    return (
      <OverlayTemplate key={`vote-${activity.endsAt}-${myCharacterId}`} label="Votazione" tone="wax">
        <VoteOverlay {...{ activity, characters, myCharacterId, notes, clockOffset, onVote }} />
      </OverlayTemplate>
    )

  if (activity?.kind === 'accusation')
    return (
      <OverlayTemplate key={`accusation-${activity.endsAt}-${myCharacterId}`} label="Accusa finale" tone="wax">
        <AccusationOverlay {...{ activity, characters, myCharacterId, notes, clockOffset }} onSubmit={onAccuse} />
      </OverlayTemplate>
    )

  if (activity?.kind === 'awaitingReveal')
    return (
      <OverlayTemplate key="awaiting" label="In attesa della soluzione" tone="night">
        <AwaitingReveal />
      </OverlayTemplate>
    )

  if (unseenVote && (activity?.kind !== 'defense' || activity.endsAt === null))
    return (
      <OverlayTemplate key="result" label="Risultato della votazione" tone="wax">
        <VoteResultOverlay result={unseenVote} onClose={onVoteSeen} />
      </OverlayTemplate>
    )

  if (activity?.kind === 'defense')
    return (
      <OverlayTemplate key="defense" label="Difesa" tone="wax">
        <DefenseOverlay
          characterName={characters.find((character) => character.id === activity.characterId)?.name || 'Senza nome'}
          mine={activity.characterId === myCharacterId}
          endsAt={activity.endsAt}
          duration={activity.duration}
          clockOffset={clockOffset}
        />
      </OverlayTemplate>
    )

  if (newAct)
    return (
      <OverlayTemplate key={`act-${newAct.id}`} label="Comincia un nuovo atto" tone="stage">
        <ActCurtain number={view.acts.length} title={newAct.title} onCue={onCue} onClosed={onActClosed} onDone={onActSeen} />
      </OverlayTemplate>
    )

  return null
}
