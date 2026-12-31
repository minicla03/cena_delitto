import type { Clue } from '../../../shared/story'

export function recipientsText(recipients: Clue['recipients'], characters: { id: string; name: string }[]): string {
  if (recipients === 'all') return 'Per tutti'
  const names = characters.filter(({ id }) => recipients.includes(id)).map(({ name }) => name || 'Senza nome')
  return names.length > 0 ? `Solo ${new Intl.ListFormat('it').format(names)}` : 'Nessun destinatario'
}
