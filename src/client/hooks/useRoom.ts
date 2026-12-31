import { useCallback, useEffect, useRef, useState } from 'react'
import { changeNote, type Notebook, type NoteChange } from '../../shared/notebook'
import type { RoomCommand } from '../../shared/protocol'
import type { AdminView, PlayerView } from '../../shared/views'
import { AppError } from '../errors'
import { socketUrl } from '../services/api'
import { RoomConnection, type ConnectionStatus } from '../services/room-connection'
import { loadSession, type Role } from '../services/session'

interface Views {
  player: PlayerView
  admin: AdminView
}

export interface RoomState<V> {
  view: V | null
  /** Scarto tra l'orologio del server e quello del telefono. */
  clockOffset: number
  /** Null finché non arrivano dal server. */
  notes: Notebook | null
  status: ConnectionStatus
  send(command: RoomCommand): Promise<void>
  saveNote(characterId: string, change: NoteChange): void
}

/** Collega una pagina alla stanza, con la sessione salvata su questo dispositivo. */
export function useRoom<R extends Role>(code: string, role: R): RoomState<Views[R]> {
  const [token] = useState(() => loadSession(code, role))
  const [received, setReceived] = useState<{ view: Views[R]; clockOffset: number } | null>(null)
  const [notes, setNotes] = useState<Notebook | null>(null)
  const [status, setStatus] = useState<ConnectionStatus>(token ? 'connecting' : 'denied')
  const connection = useRef<RoomConnection>(null)

  useEffect(() => {
    if (!token) return
    const room = new RoomConnection(socketUrl(code), token, {
      onView: (view) => setReceived({ view: view as Views[R], clockOffset: view.serverNow - Date.now() }),
      onNotes: (saved) => setNotes((mine) => ({ ...saved, ...mine })),
      onStatus: setStatus,
    })
    connection.current = room
    room.start()
    return () => room.stop()
  }, [code, token])

  const send = useCallback(
    (command: RoomCommand) => connection.current?.send(command) ?? Promise.reject(new AppError('offline')),
    [],
  )
  const saveNote = useCallback((characterId: string, change: NoteChange) => {
    setNotes((mine) => ({ ...mine, [characterId]: changeNote(mine?.[characterId], change) }))
    connection.current?.sendNote(characterId, change)
  }, [])

  return { view: received?.view ?? null, clockOffset: received?.clockOffset ?? 0, notes, status, send, saveNote }
}
