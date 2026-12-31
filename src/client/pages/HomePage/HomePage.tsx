import { useNavigate } from 'react-router'
import { Button } from '../../components/atoms/Button/Button'
import { CodeForm } from '../../components/organisms/CodeForm/CodeForm'
import { MyRooms } from '../../components/organisms/MyRooms/MyRooms'
import { EntryTemplate } from '../../components/templates/EntryTemplate/EntryTemplate'
import { useMyRooms } from '../../hooks/useMyRooms'
import { api } from '../../services/api'

export function HomePage() {
  const navigate = useNavigate()
  const rooms = useMyRooms()

  const enter = async (code: string) => {
    await api.findRoom(code)
    await navigate(`/s/${code}`)
  }

  return (
    <EntryTemplate
      title="Cena con delitto"
      lead="Inquadra il QR code del regista, oppure scrivi il codice della stanza."
      footer={<Button look="link" onClick={() => void navigate('/nuova')}>Organizzo io una cena</Button>}
    >
      <CodeForm onCode={enter} />
      <MyRooms rooms={rooms} onOpen={(code) => void navigate(`/s/${code}/regia`)} />
    </EntryTemplate>
  )
}
