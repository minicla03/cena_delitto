import { useState } from 'react'
import type { Notebook } from '../../../../shared/notebook'
import type { PlayerActivity, PublicCharacter } from '../../../../shared/views'
import { errorMessage } from '../../../errors'
import { ChoiceList } from '../../molecules/ChoiceList/ChoiceList'
import { ErrorText } from '../../molecules/ErrorText/ErrorText'
import { TimedHeader } from '../../molecules/TimedHeader/TimedHeader'
import { suspectOptions } from '../suspect-options'
import stack from '../stack.module.css'

interface Props {
  activity: Extract<PlayerActivity, { kind: 'vote' }>
  characters: PublicCharacter[]
  myCharacterId: string | null
  notes: Notebook
  clockOffset: number
  onVote(characterId: string): Promise<void>
}

export function VoteOverlay({ activity, characters, myCharacterId, notes, clockOffset, onVote }: Props) {
  // La scelta si vede subito; appena il server risponde fa fede quella registrata.
  const [picked, setPicked] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const choose = async (characterId: string) => {
    setPicked(characterId)
    setError(null)
    try {
      await onVote(characterId)
    } catch (reason) {
      setError(errorMessage(reason))
    }
    // Nel frattempo si può aver scelto altro: quella scelta aspetta la propria risposta.
    setPicked((current) => (current === characterId ? null : current))
  }

  return (
    <div className={stack.stack}>
      <TimedHeader title="Chi accusi?" endsAt={activity.endsAt} duration={activity.duration} clockOffset={clockOffset}>
        <div>
          <p>Il voto è segreto.</p>
          <p>{`Hanno votato ${activity.votesCast} su ${activity.voters}`}</p>
        </div>
      </TimedHeader>
      {myCharacterId === null ? (
        <p>Stai assistendo a questa votazione</p>
      ) : (
        <>
          <ErrorText>{error}</ErrorText>
          <ChoiceList
            legend="Chi accusi?"
            onWax
            options={suspectOptions(characters, myCharacterId, notes)}
            value={picked ?? activity.myChoice}
            onChange={(id) => void choose(id)}
          />
          <p className={stack.center}>Puoi cambiare idea finché la candela brucia.</p>
        </>
      )}
    </div>
  )
}
