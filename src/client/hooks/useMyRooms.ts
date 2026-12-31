import { useEffect, useState } from 'react'
import { AppError } from '../errors'
import { api } from '../services/api'
import { adminRooms, clearSession } from '../services/session'

export interface MyRoom {
  code: string
  /** Null finché il server non risponde. */
  title: string | null
}

/** Le stanze che questo dispositivo dirige. Quelle eliminate si dimenticano, senza rete restano in elenco. */
export function useMyRooms(): MyRoom[] {
  const [rooms, setRooms] = useState<MyRoom[]>(() => adminRooms().map((code) => ({ code, title: null })))

  useEffect(() => {
    for (const code of adminRooms())
      api.findRoom(code).then(
        ({ title }) => setRooms((all) => all.map((room) => (room.code === code ? { code, title } : room))),
        (error: unknown) => {
          if (!(error instanceof AppError) || error.code !== 'not_found') return
          clearSession(code, 'admin')
          setRooms((all) => all.filter((room) => room.code !== code))
        },
      )
  }, [])

  return rooms
}
