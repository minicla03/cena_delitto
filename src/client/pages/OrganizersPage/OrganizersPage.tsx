import { useState } from 'react'
import { useNavigate } from 'react-router'
import type { Organizer, OrganizerChange } from '../../../shared/organizers'
import { Button } from '../../components/atoms/Button/Button'
import { OrganizerForm } from '../../components/organisms/OrganizerForm/OrganizerForm'
import { OrganizerManager } from '../../components/organisms/OrganizerManager/OrganizerManager'
import { EntryTemplate } from '../../components/templates/EntryTemplate/EntryTemplate'
import { api } from '../../services/api'

/** Riservata a chi ha la password principale, che resta in memoria solo finché la pagina è aperta. */
export function OrganizersPage() {
  const navigate = useNavigate()
  const [access, setAccess] = useState<{ password: string; organizers: Organizer[] } | null>(null)

  const send = async (password: string, change?: OrganizerChange) => {
    const { organizers } = await api.organizers(password, change)
    setAccess({ password, organizers })
  }

  return (
    <EntryTemplate
      title="Organizzatori"
      lead={access ? 'Ognuno apre solo le stanze che ha creato. Tu le apri tutte.' : 'Dai ad altri una password per organizzare le loro cene. Serve la password principale.'}
      footer={<Button look="link" onClick={() => void navigate('/nuova')}>Indietro</Button>}
    >
      {access ? (
        <OrganizerManager organizers={access.organizers} onChange={(change) => send(access.password, change)} />
      ) : (
        <OrganizerForm submitLabel="Continua" onSubmit={(password) => send(password)} />
      )}
    </EntryTemplate>
  )
}
