import { useNavigate } from 'react-router'
import { Button } from '../../components/atoms/Button/Button'
import { OrganizerForm } from '../../components/organisms/OrganizerForm/OrganizerForm'
import { EntryTemplate } from '../../components/templates/EntryTemplate/EntryTemplate'
import { api } from '../../services/api'
import { saveSession } from '../../services/session'

export function CreateRoomPage() {
  const navigate = useNavigate()

  const create = async (password: string) => {
    const { code, token } = await api.createRoom(password)
    saveSession(code, 'admin', token)
    await navigate(`/s/${code}/regia`, { replace: true })
  }

  return (
    <EntryTemplate
      title="Prepara la serata"
      lead="Crea una stanza: poi scriverai la storia e inviterai i giocatori."
      footer={
        <>
          <Button look="link" onClick={() => void navigate('/organizzatori')}>Altri organizzatori</Button>
          <Button look="link" onClick={() => void navigate('/')}>Torna all’ingresso</Button>
        </>
      }
    >
      <OrganizerForm submitLabel="Crea la stanza" onSubmit={create} />
    </EntryTemplate>
  )
}
