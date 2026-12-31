import { z } from 'zod'

export const ORGANIZER_LIMITS = { name: 40, minPassword: 8, maxPassword: 200, count: 20 } as const

/** Chi, oltre al proprietario del sito, può creare stanze con una password sua. */
export interface Organizer {
  id: string
  name: string
}

export const organizerChangeSchema = z.discriminatedUnion('type', [
  /** Se il nome c'è già, ne cambia la password. */
  z.object({
    type: z.literal('save'),
    name: z.string().trim().min(1).max(ORGANIZER_LIMITS.name),
    password: z.string().min(ORGANIZER_LIMITS.minPassword).max(ORGANIZER_LIMITS.maxPassword),
  }),
  z.object({ type: z.literal('remove'), id: z.string().min(1).max(64) }),
])

export type OrganizerChange = z.infer<typeof organizerChangeSchema>
