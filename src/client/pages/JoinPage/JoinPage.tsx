import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { Button } from '../../components/atoms/Button/Button'
import { JoinForm } from '../../components/organisms/JoinForm/JoinForm'
import { RejoinCode } from '../../components/organisms/RejoinCode/RejoinCode'
import { RejoinForm } from '../../components/organisms/RejoinForm/RejoinForm'
import { EntryTemplate } from '../../components/templates/EntryTemplate/EntryTemplate'
import { errorMessage } from '../../errors'
import { api } from '../../services/api'
import { loadSession, saveSession } from '../../services/session'

type Lookup = { state: 'loading' } | { state: 'found'; title: string } | { state: 'failed'; message: string }

export function JoinPage() {
  const code = (useParams().code ?? '').toUpperCase()
  const navigate = useNavigate()
  const [alreadyIn] = useState(() => loadSession(code, 'player') !== null)
  const [room, setRoom] = useState<Lookup>({ state: 'loading' })
  const [rejoining, setRejoining] = useState(false)
  const [rejoinCode, setRejoinCode] = useState<string | null>(null)
  const game = `/s/${code}/gioco`

  useEffect(() => {
    if (alreadyIn) return
    api.findRoom(code).then(
      ({ title }) => setRoom({ state: 'found', title }),
      (error: unknown) => setRoom({ state: 'failed', message: errorMessage(error) }),
    )
  }, [alreadyIn, code])

  const join = async (name: string) => {
    const entry = await api.join(code, name)
    saveSession(code, 'player', entry.token)
    setRejoinCode(entry.rejoinCode)
  }

  const rejoin = async (given: string) => {
    const { token } = await api.rejoin(code, given)
    saveSession(code, 'player', token)
    await navigate(game, { replace: true })
  }

  if (alreadyIn) return <Navigate to={game} replace />

  if (room.state === 'failed')
    return (
      <EntryTemplate title="Cena con delitto" lead={room.message}>
        <Button onClick={() => void navigate('/')}>Scrivi un altro codice</Button>
      </EntryTemplate>
    )

  const title = (room.state === 'found' && room.title) || 'Cena con delitto'

  if (rejoinCode)
    return (
      <EntryTemplate title={title}>
        <RejoinCode code={rejoinCode} onContinue={() => void navigate(game, { replace: true })} />
      </EntryTemplate>
    )

  return (
    <EntryTemplate
      title={title}
      lead={`Stanza ${code}`}
      footer={
        <>
          <Button look="link" onClick={() => setRejoining(!rejoining)}>
            {rejoining ? 'È la prima volta che entro' : 'Sono già entrato, ho un codice'}
          </Button>
          <Button look="link" onClick={() => void navigate(`/s/${code}/regia`)}>Sono l’organizzatore</Button>
        </>
      }
    >
      {rejoining ? <RejoinForm onRejoin={rejoin} /> : <JoinForm onJoin={join} />}
    </EntryTemplate>
  )
}
