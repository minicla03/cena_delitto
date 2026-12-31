import type { Room } from '../domain/room'

/** Archivio di una stanza. Gli appunti stanno a parte perché la riga della stanza resti piccola. */
export class RoomRepository {
  constructor(private readonly storage: DurableObjectStorage) {}

  /** Non crea nulla: un codice inventato non deve lasciare tracce. */
  exists(): boolean {
    return this.sql.exec("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'room'").toArray().length > 0
  }

  create(room: Room): void {
    this.sql.exec('CREATE TABLE room (id INTEGER PRIMARY KEY CHECK (id = 1), json TEXT NOT NULL)')
    this.sql.exec(
      'CREATE TABLE notes (player_id TEXT, character_id TEXT, text TEXT NOT NULL, PRIMARY KEY (player_id, character_id)) WITHOUT ROWID',
    )
    this.save(room)
  }

  load(): Room | null {
    if (!this.exists()) return null
    const [row] = this.sql.exec<{ json: string }>('SELECT json FROM room').toArray()
    if (!row) return null
    // Le stanze salvate prima che esistesse il colpo di scena non hanno `blackout`.
    const saved = JSON.parse(row.json) as Omit<Room, 'blackout'> & Partial<Pick<Room, 'blackout'>>
    return { ...saved, blackout: saved.blackout ?? null }
  }

  save(room: Room): void {
    this.sql.exec('INSERT OR REPLACE INTO room (id, json) VALUES (1, ?)', JSON.stringify(room))
  }

  notesOf(playerId: string): Record<string, string> {
    const rows = this.sql
      .exec<{ character_id: string; text: string }>('SELECT character_id, text FROM notes WHERE player_id = ?', playerId)
      .toArray()
    return Object.fromEntries(rows.map((row) => [row.character_id, row.text]))
  }

  saveNote(playerId: string, characterId: string, text: string): void {
    this.sql.exec('INSERT OR REPLACE INTO notes (player_id, character_id, text) VALUES (?, ?, ?)', playerId, characterId, text)
  }

  async clear(): Promise<void> {
    await this.storage.deleteAlarm()
    await this.storage.deleteAll()
  }

  private get sql(): SqlStorage {
    return this.storage.sql
  }
}
