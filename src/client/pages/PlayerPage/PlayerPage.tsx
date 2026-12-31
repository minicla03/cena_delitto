import { useCallback, useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import type { Accusation } from '../../../shared/story'
import type { PlayerView } from '../../../shared/views'
import { Button } from '../../components/atoms/Button/Button'
import { Toggle } from '../../components/atoms/Toggle/Toggle'
import { ConnectionBanner } from '../../components/molecules/ConnectionBanner/ConnectionBanner'
import { TabBar } from '../../components/molecules/TabBar/TabBar'
import { ClueList } from '../../components/organisms/ClueList/ClueList'
import { RevealPanel } from '../../components/organisms/RevealPanel/RevealPanel'
import { SecretSheet } from '../../components/organisms/SecretSheet/SecretSheet'
import { StoryFeed } from '../../components/organisms/StoryFeed/StoryFeed'
import { SuspectNotebook } from '../../components/organisms/SuspectNotebook/SuspectNotebook'
import { VoteHistory } from '../../components/organisms/VoteHistory/VoteHistory'
import { VoteRequestBar } from '../../components/organisms/VoteRequestBar/VoteRequestBar'
import { MessageTemplate } from '../../components/templates/MessageTemplate/MessageTemplate'
import { PlayerTemplate } from '../../components/templates/PlayerTemplate/PlayerTemplate'
import { useCues } from '../../hooks/useCues'
import { useRoom, type RoomState } from '../../hooks/useRoom'
import { useSeen } from '../../hooks/useSeen'
import { useSounds } from '../../hooks/useSounds'
import { useTicking } from '../../hooks/useTicking'
import { clearSession } from '../../services/session'
import { PlayerOverlay } from './PlayerOverlay'
import css from './PlayerPage.module.css'

export function PlayerPage() {
  const code = (useParams().code ?? '').toUpperCase()
  const room = useRoom(code, 'player')
  const navigate = useNavigate()

  if (room.status === 'denied') return <Leave code={code} />
  if (room.status === 'removed' || room.status === 'deleted')
    return (
      <MessageTemplate title={room.status === 'removed' ? 'Il regista ti ha tolto dalla stanza' : 'Questa stanza è stata chiusa'}>
        <Button
          onClick={() => {
            clearSession(code, 'player')
            void navigate(room.status === 'removed' ? `/s/${code}` : '/', { replace: true })
          }}
        >
          Torna all’ingresso
        </Button>
      </MessageTemplate>
    )

  return (
    <>
      <ConnectionBanner offline={room.status === 'offline'} />
      {room.view ? <Game room={room} view={room.view} /> : <MessageTemplate title="Entro nella stanza…" />}
    </>
  )
}

/** La sessione salvata non vale più: si torna all'ingresso della stanza. */
function Leave({ code }: { code: string }) {
  clearSession(code, 'player')
  return <Navigate to={`/s/${code}`} replace />
}

type Tab = 'outcome' | 'story' | 'character' | 'clues' | 'notebook'

function Game({ room, view }: { room: RoomState<PlayerView>; view: PlayerView }) {
  const { send, saveNote, clockOffset } = room
  const concluded = view.phase === 'concluded'
  const [tab, setTab] = useState<Tab>(concluded ? 'outcome' : 'story')
  const [wasConcluded, setWasConcluded] = useState(concluded)
  if (concluded !== wasConcluded) {
    setWasConcluded(concluded)
    setTab('outcome')
  }

  const clueIds = useMemo(() => view.clues.map((clue) => clue.id), [view.clues])
  const actIds = useMemo(() => view.acts.map((act) => act.id), [view.acts])
  const voteIds = useMemo(() => view.pastVotes.map((vote) => vote.id), [view.pastVotes])
  const clues = useSeen(`cena:indizi:${view.code}`, clueIds)
  const acts = useSeen(`cena:atti:${view.code}`, actIds)
  const votes = useSeen(`cena:voti:${view.code}`, voteIds)

  const sound = useSounds()
  useCues(view.blackout?.id ?? null, clueIds, sound.play)
  useTicking(view.activity && 'endsAt' in view.activity ? view.activity.endsAt : null, clockOffset, sound.play)

  const select = (next: Tab) => {
    if (tab === 'clues' && next !== 'clues') clues.markSeen()
    setTab(next)
    window.scrollTo(0, 0)
  }

  const requestVote = useCallback(() => send({ type: 'vote.request' }), [send])
  const castVote = useCallback((characterId: string) => send({ type: 'vote.cast', characterId }), [send])
  const submitAccusation = useCallback((accusation: Accusation) => send({ type: 'accusation.submit', ...accusation }), [send])

  const names = Object.fromEntries(view.characters.map((character) => [character.id, character.name]))
  const currentAct = view.acts.at(-1)
  const lastVote = view.pastVotes.at(-1)

  return (
    <PlayerTemplate
      action={
        view.request.state !== 'unavailable' && (
          <VoteRequestBar request={view.request} clockOffset={clockOffset} onRequest={requestVote} />
        )
      }
      nav={
        <TabBar<Tab>
          label="Sezioni"
          current={tab}
          onSelect={select}
          tabs={[
            ...(concluded ? [{ id: 'outcome' as const, label: 'Finale' }] : []),
            { id: 'story', label: 'Storia' },
            { id: 'character', label: 'Personaggio' },
            { id: 'clues', label: 'Indizi', count: tab === 'clues' ? 0 : clues.unseen.size },
            { id: 'notebook', label: 'Taccuino' },
          ]}
        />
      }
      overlay={PlayerOverlay({
        view,
        clockOffset,
        notes: room.notes ?? {},
        unseenVote: lastVote && votes.unseen.has(lastVote.id) ? lastVote : null,
        onVoteSeen: votes.markSeen,
        newAct: view.phase === 'running' && currentAct && acts.unseen.has(currentAct.id) ? currentAct : null,
        onActClosed: () => select('story'),
        onActSeen: acts.markSeen,
        onCue: sound.play,
        onVote: castVote,
        onAccuse: submitAccusation,
      })}
    >
      {tab === 'outcome' && view.outcome && <RevealPanel outcome={view.outcome} names={names} />}
      {tab === 'story' && (
        <div className={css.sections}>
          <StoryFeed title={view.title} intro={view.intro} acts={view.acts} />
          <VoteHistory votes={view.pastVotes} />
          <Toggle label="Suoni" checked={sound.enabled} onChange={sound.setEnabled} />
        </div>
      )}
      {tab === 'character' && <SecretSheet playerName={view.me.name} sheet={view.me.sheet} onOpen={() => sound.playOnTouch('seal')} />}
      {tab === 'clues' && <ClueList clues={view.clues} newIds={clues.unseen} />}
      {tab === 'notebook' && room.notes && (
        <SuspectNotebook
          characters={view.characters}
          myCharacterId={view.me.sheet?.id ?? null}
          notes={room.notes}
          onNote={saveNote}
        />
      )}
    </PlayerTemplate>
  )
}
