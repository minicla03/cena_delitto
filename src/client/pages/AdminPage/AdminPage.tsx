import { useCallback, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import type { Story } from '../../../shared/story'
import { storyFile } from '../../../shared/story-file'
import type { AdminView } from '../../../shared/views'
import { Button } from '../../components/atoms/Button/Button'
import { Toggle } from '../../components/atoms/Toggle/Toggle'
import { ConnectionBanner } from '../../components/molecules/ConnectionBanner/ConnectionBanner'
import { TabBar } from '../../components/molecules/TabBar/TabBar'
import { DeleteRoom } from '../../components/organisms/DeleteRoom/DeleteRoom'
import { RequestAlert } from '../../components/organisms/RequestAlert/RequestAlert'
import { RoomSettings } from '../../components/organisms/RoomSettings/RoomSettings'
import { RoomShare } from '../../components/organisms/RoomShare/RoomShare'
import { RosterTable } from '../../components/organisms/RosterTable/RosterTable'
import { StoryEditor } from '../../components/organisms/StoryEditor/StoryEditor'
import { StoryTransfer } from '../../components/organisms/StoryTransfer/StoryTransfer'
import { AdminTemplate } from '../../components/templates/AdminTemplate/AdminTemplate'
import { MessageTemplate } from '../../components/templates/MessageTemplate/MessageTemplate'
import { useCues } from '../../hooks/useCues'
import { useRoom, type RoomState } from '../../hooks/useRoom'
import { useSounds } from '../../hooks/useSounds'
import { downloadJson, fileNameOf } from '../../services/download'
import { clearSession } from '../../services/session'
import { Direction } from './Direction'
import css from './AdminPage.module.css'

export function AdminPage() {
  const code = (useParams().code ?? '').toUpperCase()
  const room = useRoom(code, 'admin')
  const navigate = useNavigate()

  if (room.status === 'denied') {
    clearSession(code, 'admin')
    return <Navigate to={`/s/${code}/regia/accesso`} replace />
  }
  if (room.status === 'deleted')
    return (
      <MessageTemplate title="La stanza è stata eliminata">
        <Button
          onClick={() => {
            clearSession(code, 'admin')
            void navigate('/', { replace: true })
          }}
        >
          Torna all’ingresso
        </Button>
      </MessageTemplate>
    )

  return (
    <>
      <ConnectionBanner offline={room.status === 'offline'} />
      {room.view ? <Desk room={room} view={room.view} /> : <MessageTemplate title="Apro la regia…" />}
    </>
  )
}

/** L'admin sente il tuono, utile se il computer è collegato alle casse. Gli indizi li sblocca da sé. */
const NO_CLUES: string[] = []

type Tab = 'direction' | 'players' | 'story' | 'room'

function Desk({ room: { send, clockOffset }, view }: { room: RoomState<AdminView>; view: AdminView }) {
  const [tab, setTab] = useState<Tab>(view.phase === 'preparation' && view.story.characters.length === 0 ? 'story' : 'direction')
  const deleteRoom = useCallback(() => send({ type: 'room.delete' }), [send])
  const importStory = useCallback((story: Story) => send({ type: 'story.import', story }), [send])
  const sound = useSounds()
  useCues(view.blackout?.id ?? null, NO_CLUES, sound.play)
  const requester = view.players.find((player) => player.id === view.requestedBy)

  const select = (next: Tab) => {
    setTab(next)
    window.scrollTo(0, 0)
  }

  return (
    <AdminTemplate
      alert={requester && <RequestAlert playerName={requester.name} seconds={view.settings.voteSeconds} onCommand={send} />}
      nav={
        <TabBar<Tab>
          label="Sezioni"
          current={tab}
          onSelect={select}
          tabs={[
            { id: 'direction', label: 'Regia' },
            { id: 'players', label: 'Giocatori' },
            { id: 'story', label: 'Storia' },
            { id: 'room', label: 'Stanza' },
          ]}
        />
      }
    >
      {tab === 'direction' && <Direction view={view} clockOffset={clockOffset} onCommand={send} />}
      {tab === 'players' && <RosterTable players={view.players} characters={view.story.characters} onCommand={send} />}
      {/* Resta montata anche nascosta: un testo non ancora salvato non deve sparire cambiando sezione. */}
      <div hidden={tab !== 'story'} className={css.sections}>
        {view.phase === 'concluded' && <p>La serata è conclusa: la storia non si può più modificare.</p>}
        <fieldset disabled={view.phase === 'concluded'}>
          <StoryEditor story={view.story} onCommand={send} />
        </fieldset>
        <StoryTransfer
          canImport={view.phase === 'preparation'}
          onExport={() => downloadJson(fileNameOf(view.story.title), storyFile(view.story))}
          onImport={importStory}
        />
      </div>
      {tab === 'room' && (
        <div className={css.sections}>
          <RoomShare code={view.code} url={`${location.origin}/s/${view.code}`} />
          <Toggle label="Suoni su questo dispositivo" checked={sound.enabled} onChange={sound.setEnabled} />
          <RoomSettings settings={view.settings} onCommand={send} />
          <DeleteRoom code={view.code} onDelete={deleteRoom} />
        </div>
      )}
    </AdminTemplate>
  )
}
