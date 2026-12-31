import { MAIN_ORGANIZER, type Room } from '../domain/room'
import { changeNote, type Mark, type Notebook, type NoteChange } from '../shared/notebook'

/** Archivio di una stanza. Gli appunti stanno a parte perché la riga della stanza resti piccola. */
export class RoomRepository {
  constructor(private readonly storage: DurableObjectStorage) {
    if (this.exists()) this.upgrade()
  }

  /** Non crea nulla: un codice inventato non deve lasciare tracce. */
  exists(): boolean {
    return this.sql.exec("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'room'").toArray().length > 0
  }

  create(room: Room): void {
    this.sql.exec('CREATE TABLE room (id INTEGER PRIMARY KEY CHECK (id = 1), json TEXT NOT NULL)')
    this.sql.exec(
      'CREATE TABLE notes (player_id TEXT, character_id TEXT, text TEXT NOT NULL, mark TEXT, PRIMARY KEY (player_id, character_id)) WITHOUT ROWID',
    )
    this.save(room)
  }

  load(): Room | null {
    if (!this.exists()) return null
    const [row] = this.sql.exec<{ json: string }>('SELECT json FROM room').toArray()
    if (!row) return null
    // Campi che mancano alle stanze salvate prima del colpo di scena e degli altri organizzatori.
    const saved = JSON.parse(row.json) as Omit<Room, 'blackout' | 'ownerId'> & Partial<Pick<Room, 'blackout' | 'ownerId'>>
    return { ...saved, blackout: saved.blackout ?? null, ownerId: saved.ownerId ?? MAIN_ORGANIZER }
  }

  save(room: Room): void {
    this.sql.exec('INSERT OR REPLACE INTO room (id, json) VALUES (1, ?)', JSON.stringify(room))
  }

  notesOf(playerId: string): Notebook {
    const rows = this.sql
      .exec<{ character_id: string; text: string; mark: Mark | null }>(
        'SELECT character_id, text, mark FROM notes WHERE player_id = ?',
        playerId,
      )
      .toArray()
    return Object.fromEntries(rows.map(({ character_id, text, mark }) => [character_id, { text, mark }]))
  }

  saveNote(playerId: string, characterId: string, change: NoteChange): void {
    const { text, mark } = changeNote(this.notesOf(playerId)[characterId], change)
    this.sql.exec(
      'INSERT OR REPLACE INTO notes (player_id, character_id, text, mark) VALUES (?, ?, ?, ?)',
      playerId,
      characterId,
      text,
      mark,
    )
  }

  async clear(): Promise<void> {
    await this.storage.deleteAlarm()
    await this.storage.deleteAll()
  }

  /** Le stanze create prima dei sospetti hanno appunti di solo testo. */
  private upgrade(): void {
    const columns = this.sql.exec<{ name: string }>('PRAGMA table_info(notes)').toArray()
    if (!columns.some((column) => column.name === 'mark')) this.sql.exec('ALTER TABLE notes ADD COLUMN mark TEXT')
  }

  private get sql(): SqlStorage {
    return this.storage.sql
  }
}
