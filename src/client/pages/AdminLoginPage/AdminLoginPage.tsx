import { useNavigate, useParams } from 'react-router'
import { OrganizerForm } from '../../components/organisms/OrganizerForm/OrganizerForm'
import { EntryTemplate } from '../../components/templates/EntryTemplate/EntryTemplate'
import { api } from '../../services/api'
import { saveSession } from '../../services/session'

export function AdminLoginPage() {
  const code = (useParams().code ?? '').toUpperCase()
  const navigate = useNavigate()

  const login = async (password: string) => {
    const { token } = await api.adminLogin(code, password)
    saveSession(code, 'admin', token)
    await navigate(`/s/${code}/regia`, { replace: true })
  }

  return (
    <EntryTemplate title="Torna alla regia" lead={`Stanza ${code}`}>
      <OrganizerForm submitLabel="Entra come regista" onSubmit={login} />
    </EntryTemplate>
  )
}
