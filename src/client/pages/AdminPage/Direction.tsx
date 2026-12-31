import type { Command } from '../../../shared/protocol'
import type { AdminView } from '../../../shared/views'
import { ActControl } from '../../components/organisms/ActControl/ActControl'
import { ActivityControl } from '../../components/organisms/ActivityControl/ActivityControl'
import { BlackoutControl } from '../../components/organisms/BlackoutControl/BlackoutControl'
import { ClueBoard } from '../../components/organisms/ClueBoard/ClueBoard'
import { RevealPanel } from '../../components/organisms/RevealPanel/RevealPanel'
import { StartGame } from '../../components/organisms/StartGame/StartGame'
import { VoteHistory } from '../../components/organisms/VoteHistory/VoteHistory'
import css from './AdminPage.module.css'

interface Props {
  view: AdminView
  clockOffset: number
  onCommand(command: Command): Promise<void>
}

/** La schermata della serata: cambia con la fase. */
export function Direction({ view, clockOffset, onCommand }: Props) {
  const { story, players, activity } = view
  const names = Object.fromEntries(story.characters.map((character) => [character.id, character.name]))

  if (view.outcome) return <RevealPanel outcome={view.outcome} names={names} />

  if (view.phase === 'preparation')
    return (
      <StartGame
        unassigned={players.filter((player) => player.characterId === null).map((player) => player.name)}
        hasCulprit={story.characters.some((character) => character.guilty)}
        hasSolution={story.solution.trim() !== ''}
        distributed={view.distributed}
        onCommand={onCommand}
      />
    )

  return (
    <div className={css.sections}>
      <ActControl acts={story.acts} currentActId={view.currentActId} onCommand={onCommand} />
      <ActivityControl
        activity={activity}
        characterName={(activity?.characterId && names[activity.characterId]) || 'Senza nome'}
        clockOffset={clockOffset}
        onCommand={onCommand}
      />
      {!activity && <BlackoutControl code={view.code} text={view.blackout?.text ?? null} onCommand={onCommand} />}
      <ClueBoard
        clues={story.clues}
        characters={story.characters}
        currentActId={view.currentActId}
        unlocked={view.unlocked}
        onCommand={onCommand}
      />
      <VoteHistory votes={view.pastVotes} />
    </div>
  )
}
