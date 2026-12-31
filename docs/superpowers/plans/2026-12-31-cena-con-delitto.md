# Cena con delitto: piano di lavoro

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Una web app con cui un admin prepara e dirige una cena con delitto e gli invitati giocano dal telefono.

**Architecture:** Le regole del gioco sono funzioni pure (`domain`), senza rete né orologio. Un Durable Object per stanza le applica, salva lo stato e invia a ogni persona una vista filtrata. L'interfaccia React riceve solo viste già filtrate ed è organizzata con l'atomic design.

**Tech Stack:** TypeScript 6.0, React 19, React Router 8, Vite 8, Cloudflare Workers e Durable Objects (SQLite), Zod 4, Vitest 5 con `@cloudflare/vitest-plugin`, Testing Library, Playwright.

**Spec:** [2026-12-31-cena-con-delitto-design.md](../specs/2026-12-31-cena-con-delitto-design.md)

## Global Constraints

- Node >= 22.19. TypeScript fissato a `~6.0.3`: `typescript-eslint` 8.79 non supporta la 6.1 e successive. `strict` e `noUncheckedIndexedAccess` attivi, nessun `any`.
- Piano gratuito di Cloudflare: Durable Object solo con SQLite, WebSocket con ibernazione.
- Un giocatore non riceve mai segreti altrui, indizi non sbloccati, atti futuri, colpevoli o soluzione prima della rivelazione.
- Nessuno, admin compreso, riceve chi ha votato chi. Le accuse finali sono visibili a tutti solo dopo la rivelazione.
- Un giocatore ha al massimo un personaggio e viceversa. Senza personaggio non si vota.
- Durate in secondi: votazione 60 (30–300), difesa 60 (30–300), accusa finale 180 (60–600). Attesa dopo una richiesta ignorata: 120.
- Massimo 30 giocatori. Codice stanza: 6 caratteri da `ABCDEFGHJKMNPQRSTUVWXYZ23456789`. Codice di rientro: 6 cifre.
- Limiti di testo: campi brevi 120 caratteri, testi lunghi 10.000, appunti 2.000, storia intera 500 KB in JSON.
- Interfaccia in italiano, identificatori del codice in inglese. Testo base almeno 18px, aree toccabili almeno 44px, contrasto almeno 4,5:1.
- Il server decide il tempo: ogni vista contiene `serverNow` e il client calcola lo scarto.
- Password e file `.dev.vars` mai nel repository.

## Regole di struttura

| Cartella | Responsabilità | Può importare |
|---|---|---|
| `src/shared` | tipi della storia, viste, protocollo, schemi Zod | niente |
| `src/domain` | regole del gioco, pure e immutabili | `shared` |
| `src/server` | HTTP, WebSocket, archivio, credenziali | `domain`, `shared` |
| `src/client` | interfaccia | `shared` |

Atomic design in `src/client/components`. Ogni livello importa solo dai precedenti:

- **atoms:** elementi singoli (pulsante, campo, foglio). Nessuna conoscenza del gioco.
- **molecules:** piccoli gruppi di atomi, con proprietà semplici (testi, numeri, callback).
- **organisms:** sezioni complete, che ricevono tipi di `shared` e callback. Nessun accesso alla rete.
- **templates:** disposizione della pagina, senza dati.
- **pages** (`src/client/pages`): le uniche che usano hook e servizi e distribuiscono i dati.

Ogni componente ha una cartella con `Nome.tsx`, `Nome.module.css` e, se ha un comportamento, `Nome.test.tsx`. ESLint fa rispettare queste regole con `no-restricted-imports`, configurato per cartella.

## Review Focus

1. **Doppio tocco su "Entra":** un solo ingresso, non "nome già usato" con sessione persa (Task 10).
2. **Telefono bloccato durante un voto e poi riaperto:** tempo residuo corretto, o risultato se è chiuso (Task 9 e 15).
3. **L'admin scrive mentre arriva un aggiornamento:** il testo in corso non viene sovrascritto (Task 13).
4. **Giocatore rimosso o riassegnato durante un voto:** il suo voto decade e, se tutti gli altri hanno votato, la votazione si chiude (Task 4).
5. **Testi incollati con a capo, accenti, emoji o `<b>`:** mostrati alla lettera, con i paragrafi conservati (Task 11).

---

### Task 1: Base del progetto

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `wrangler.jsonc`, `eslint.config.js`, `.gitignore`, `.dev.vars.example`, `index.html`
- Create: `src/server/index.ts`, `src/client/main.tsx`
- Test: `src/server/index.test.ts`

**Interfaces:**
- Produces: script npm `dev`, `build`, `typecheck`, `lint`, `test:domain`, `test:worker`, `test:client`, `e2e`, `deploy`. Tre progetti Vitest: `domain` (node), `worker` (`cloudflareTest`), `client` (jsdom).
- Produces: binding `ROOM` (classe `RoomObject`) e `GATE` (classe `GateObject`), dichiarati in `migrations` con `new_sqlite_classes`; segreto `ORGANIZER_PASSWORD`.

- [ ] **Step 1:** Primo commit su `main` con spec e piano, poi `git switch -c feature/webapp`.
- [ ] **Step 2:** Installa le dipendenze e scrivi le configurazioni. In `wrangler.jsonc`: `assets.not_found_handling: "single-page-application"`, `run_worker_first: ["/api/*"]`. `vite.config.ts` usa i plugin `react()` e `cloudflare()`. I tipi del Worker si generano con `wrangler types`. `.gitignore` esclude `node_modules`, `dist`, `.wrangler`, `.dev.vars`.
- [ ] **Step 3:** Scrivi il test:

```ts
import { exports } from 'cloudflare:workers'
it('risponde allo stato di salute', async () => {
  const res = await exports.default.fetch('https://x/api/health')
  expect(await res.json()).toEqual({ ok: true })
})
it('risponde 404 JSON alle API sconosciute', async () => {
  expect((await exports.default.fetch('https://x/api/boh')).status).toBe(404)
})
```

- [ ] **Step 4:** Esegui `npm run test:worker`. Atteso: FAIL.
- [ ] **Step 5:** Implementa il router minimo in `src/server/index.ts`, le due classi vuote e una pagina React con il titolo "Cena con delitto".
- [ ] **Step 6:** Esegui in parallelo `typecheck`, `lint`, `test:worker`, `build`. Atteso: tutto PASS. Verifica che un import di `src/domain` da `src/client` faccia fallire `lint`, poi toglilo.
- [ ] **Step 7:** Commit `chore: base del progetto`.

### Task 2: Storia

**Files:**
- Create: `src/shared/story.ts`, `src/shared/protocol.ts`, `src/domain/room.ts`, `src/domain/result.ts`, `src/domain/story.ts`
- Test: `src/domain/story.test.ts`, `src/domain/test-support.ts`

**Interfaces:**
- Produces, in `shared/story.ts` (tipi e schemi Zod):

```ts
interface Character { id: string; name: string; publicInfo: string; secrets: string; goal: string; costume: string; accusable: boolean; guilty: boolean }
interface Act { id: string; title: string; text: string }
interface Clue { id: string; title: string; text: string; actId: string | null; recipients: 'all' | string[] }
type Phase = 'preparation' | 'running' | 'concluded'
interface Settings { voteSeconds: number; defenseSeconds: number; accusationSeconds: number }
interface Accusation { characterId: string; motive: string; weapon: string; confirmed: boolean }
interface Story { title: string; intro: string; characters: Character[]; acts: Act[]; clues: Clue[]; solution: string }
```

- Produces, in `domain/room.ts`:

```ts
interface Player { id: string; name: string; characterId: string | null; rejoinCode: string; tokenHashes: string[] }
type Activity =
  | { kind: 'vote'; endsAt: number; ballots: Record<string, string> }
  | { kind: 'defense'; queue: string[]; endsAt: number | null }   // si difende queue[0]; null = attende l'admin
  | { kind: 'accusation'; endsAt: number; entries: Record<string, Accusation> }
  | { kind: 'awaitingReveal'; entries: Record<string, Accusation> }
interface Room {
  code: string; phase: Phase; story: Story; players: Player[]; settings: Settings; distributed: boolean
  currentActId: string | null; unlocked: Record<string, number>
  voteRequest: { playerId: string; at: number } | null; cooldowns: Record<string, number>
  activity: Activity | null; pastVotes: VoteResult[]; accusations: Record<string, Accusation>
  adminTokenHashes: string[]; updatedAt: number
}
type Actor = { role: 'admin' } | { role: 'player'; playerId: string }
interface Ctx { now: number; newId(): string }
function createRoom(code: string, adminTokenHash: string, now: number): Room
```

- Produces, in `shared/protocol.ts`: `VoteResult = { id: string; closedAt: number; tally: { characterId: string; name: string; votes: number }[]; abstained: number; topIds: string[] }`, `ErrorCode` e `Command` (unione discriminata su `type`, con schema Zod `commandSchema`).
- Produces, in `domain/result.ts`: `type Result = { ok: true; room: Room } | { ok: false; error: ErrorCode }`.
- `ErrorCode`: `not_allowed | wrong_phase | not_found | name_taken | room_full | invalid | too_large | busy | no_character | request_pending | cooldown | closed | bad_credentials | too_many_attempts`.
- Comandi (solo admin): `story.basics {title,intro,solution}`, `character.save {character}`, `character.remove {id}`, `act.save {act}`, `act.remove {id}`, `act.move {id, toIndex}`, `clue.save {clue}`, `clue.remove {id}`.
- Produces: `editStory(room: Room, command: StoryCommand): Result`.

- [ ] **Step 1:** Scrivi `test-support.ts` con `makeRoom(overrides?)`: 3 personaggi `conte`, `cuoca`, `medico` (colpevole `cuoca`), 2 atti `a1`, `a2`, indizio comune `c1`, indizio `c2` solo per `medico`, giocatori `anna`, `bruno`, `carla` nello stesso ordine dei personaggi.
- [ ] **Step 2:** Scrivi i test:
  - `salva un elemento nuovo in coda e uno esistente al suo posto`
  - `togliere un personaggio libera il giocatore e lo toglie dai destinatari degli indizi`: togliendo `medico`, `carla.characterId === null` e `c2.recipients` è `[]`, mai `'all'`
  - `non toglie un personaggio durante un'attività`: errore `busy`
  - `in gioco non sposta né toglie l'atto corrente o quelli passati`: errore `wrong_phase`; un atto futuro si toglie
  - `rifiuta una storia oltre 500 KB`: errore `too_large`
  - `in fase conclusa la storia non si modifica`: errore `wrong_phase`
  - `commandSchema rifiuta un nome oltre 120 caratteri`
- [ ] **Step 3:** `npm run test:domain`. Atteso: FAIL.
- [ ] **Step 4:** Implementa i file indicati.
- [ ] **Step 5:** `npm run test:domain`. Atteso: PASS.
- [ ] **Step 6:** Commit `feat: modello e modifica della storia`.

### Task 3: Giocatori, fasi, atti e indizi

**Files:**
- Create: `src/domain/roster.ts`, `src/domain/direction.ts`
- Test: `src/domain/roster.test.ts`, `src/domain/direction.test.ts`

**Interfaces:**
- Produces: `addPlayer(room: Room, player: { id: string; name: string; rejoinCode: string; tokenHash: string }): Result`
- Produces: `assignCharacter(room: Room, playerId: string, characterId: string | null): Result`, `removePlayer(room: Room, playerId: string): Result`
- Produces: `direct(room: Room, command: DirectionCommand, ctx: Ctx): Result` per `cast.distribute`, `game.start`, `act.goto {id}`, `clue.unlock {id}`, `clue.withdraw {id}`, `settings.save {settings}`
- Comandi admin aggiuntivi: `player.assign {playerId, characterId}`, `player.remove {playerId}`

- [ ] **Step 1:** Scrivi i test:
  - `rifiuta nomi uguali ignorando maiuscole e spazi`: `" ANNA "` dà `name_taken`
  - `rifiuta il trentunesimo giocatore`: `room_full`
  - `assegnare un personaggio occupato libera il precedente interprete`
  - `rimuovere un giocatore libera il personaggio e la sua richiesta di voto`
  - `iniziare porta al primo atto e distribuisce i personaggi`: `phase 'running'`, `currentActId 'a1'`, `distributed true`
  - `si inizia anche senza atti`: `currentActId null`
  - `act.goto va avanti e indietro senza sbloccare indizi`
  - `sblocca e ritira un indizio solo a gioco in corso`: in preparazione `wrong_phase`
  - `rifiuta durate fuori intervallo`: `voteSeconds: 29` e `accusationSeconds: 601` danno `invalid`
- [ ] **Step 2:** `npm run test:domain`. Atteso: FAIL.
- [ ] **Step 3:** Implementa le funzioni.
- [ ] **Step 4:** `npm run test:domain`. Atteso: PASS.
- [ ] **Step 5:** Commit `feat: giocatori, atti e indizi`.

### Task 4: Votazione e difesa

**Files:**
- Create: `src/domain/vote.ts`
- Modify: `src/domain/roster.ts` (rimozione e riassegnazione durante un voto)
- Test: `src/domain/vote.test.ts`

**Interfaces:**
- Consumes: `Room`, `Ctx`, `Result`, `removePlayer`, `assignCharacter`
- Produces: `vote(room: Room, actor: Actor, command: VoteCommand, ctx: Ctx): Result` per `vote.request`, `vote.ignore`, `vote.start`, `vote.cast {characterId}`, `defense.start`, `defense.end`, `defense.skip`, `activity.cancel`
- Produces: `closeVote(room: Room, now: number): Room`, `expireVote(room: Room, now: number): Room`, `settleVote(room: Room, now: number): Room` (chiude se hanno votato tutti gli aventi diritto)
- `addPlayer`, `assignCharacter` e `removePlayer` non chiamano `settleVote`: lo fa `applyCommand` (Task 5) dopo ogni comando.

- [ ] **Step 1:** Scrivi i test sulla richiesta:
  - `una sola richiesta in attesa`: la seconda dà `request_pending`
  - `chi non ha un personaggio non può chiedere né votare`: `no_character`
  - `dopo un rifiuto si può richiedere solo passati 120 secondi`: a 119 s `cooldown`, a 120 s ok
  - `l'admin avvia anche senza richiesta, ma non due attività insieme`: `busy`
- [ ] **Step 2:** Scrivi i test sul voto:
  - `non si vota per sé né per chi non è accusabile`: `invalid`
  - `si può cambiare voto e conta solo l'ultimo`
  - `si chiude quando hanno votato tutti quelli con personaggio`
  - `allo scadere chi non ha votato è astenuto`
  - `un voto a endsAt o dopo è rifiutato`: `closed`
  - `un giocatore rimosso perde il voto e gli altri completi chiudono la votazione`
  - `un giocatore riassegnato perde il voto e può rivotare`
- [ ] **Step 3:** Scrivi i test sulla difesa:
  - `in parità si difendono tutti i più votati, uno alla volta`: con `conte` e `cuoca` pari, `queue` è `['conte','cuoca']` e `endsAt` è `null` finché l'admin non avvia
  - `senza voti o senza interprete non c'è difesa`: `activity === null`
  - `defense.end passa al successivo, defense.skip chiude tutto`
  - `una difesa scaduta passa al successivo in attesa dell'admin`
  - `annullare un voto non lascia risultati`: `pastVotes` invariato
- [ ] **Step 4:** `npm run test:domain`. Atteso: FAIL.
- [ ] **Step 5:** Implementa. La coda segue l'ordine dei personaggi nella storia.
- [ ] **Step 6:** `npm run test:domain`. Atteso: PASS.
- [ ] **Step 7:** Commit `feat: votazione e difesa`.

### Task 5: Accusa finale e punto d'ingresso delle regole

**Files:**
- Create: `src/domain/accusation.ts`, `src/domain/apply.ts`
- Test: `src/domain/accusation.test.ts`, `src/domain/apply.test.ts`

**Interfaces:**
- Produces: `accuse(room: Room, actor: Actor, command: AccusationCommand, ctx: Ctx): Result` per `accusation.start`, `accusation.submit {characterId, motive, weapon, confirmed}`, `accusation.reveal`
- Produces: `applyCommand(room: Room, actor: Actor, command: Command, ctx: Ctx): Result`, unico punto usato dal server: controlla il ruolo, smista, poi applica `settleVote`
- Produces: `expire(room: Room, now: number): Room` e `nextDeadline(room: Room): number | null`

- [ ] **Step 1:** Scrivi i test:
  - `si chiude quando tutti quelli con personaggio hanno confermato, poi attende la rivelazione`: `activity.kind === 'awaitingReveal'`
  - `allo scadere tiene anche le accuse non confermate`
  - `si può annullare e rifare prima della rivelazione`
  - `la rivelazione conclude il gioco e conserva le accuse`: `phase 'concluded'`, `accusations` valorizzato
  - `non si rivela prima di aver raccolto le accuse`: `wrong_phase`
  - `un giocatore non può usare nessun comando admin`: ciclo su tutti i tipi admin, sempre `not_allowed`
  - `l'admin non può votare né accusare`: `not_allowed`
  - `nextDeadline è null quando la difesa attende l'admin`
  - `applyCommand non modifica la stanza ricevuta` (stanza congelata in profondità)
- [ ] **Step 2:** `npm run test:domain`. Atteso: FAIL.
- [ ] **Step 3:** Implementa.
- [ ] **Step 4:** `npm run test:domain`. Atteso: PASS.
- [ ] **Step 5:** Commit `feat: accusa finale e rivelazione`.

### Task 6: Cosa vede ciascuno

**Files:**
- Create: `src/shared/views.ts`, `src/domain/views.ts`
- Test: `src/domain/views.test.ts`

**Interfaces:**
- Produces, in `shared/views.ts`:

```ts
interface PublicCharacter { id: string; name: string; publicInfo: string; accusable: boolean; playerName: string | null }
interface SeenClue { id: string; title: string; text: string; private: boolean; unlockedAt: number }
type PlayerActivity =
  | { kind: 'vote'; endsAt: number; myChoice: string | null; votesCast: number; voters: number }
  | { kind: 'defense'; characterId: string; endsAt: number | null }
  | { kind: 'accusation'; endsAt: number; mine: Accusation | null }
  | { kind: 'awaitingReveal' }
interface Outcome { solution: string; guiltyIds: string[]; accusations: { playerName: string; characterId: string; motive: string; weapon: string; correct: boolean }[] }
interface PlayerView {
  role: 'player'; serverNow: number; code: string; phase: Phase; title: string; intro: string
  me: { id: string; name: string; rejoinCode: string; sheet: Omit<Character, 'guilty' | 'accusable'> | null }
  characters: PublicCharacter[]; acts: Act[]; clues: SeenClue[]
  request: { state: 'available' | 'pending' | 'cooldown' | 'unavailable'; until: number | null }
  activity: PlayerActivity | null; pastVotes: VoteResult[]; outcome: Outcome | null
}
interface AdminView {
  role: 'admin'; serverNow: number; code: string; phase: Phase; story: Story; settings: Settings; distributed: boolean
  players: { id: string; name: string; characterId: string | null; rejoinCode: string; online: boolean }[]
  currentActId: string | null; unlocked: Record<string, number>; requestedBy: string | null
  activity: { kind: Activity['kind']; endsAt: number | null; characterId: string | null; done: number; total: number } | null
  pastVotes: VoteResult[]; outcome: Outcome | null
}
```

- Produces: `playerView(room: Room, playerId: string, now: number): PlayerView`, `adminView(room: Room, online: ReadonlySet<string>, now: number): AdminView`

- [ ] **Step 1:** Scrivi i test. Ogni testo segreto nella stanza di prova è una stringa riconoscibile e si cerca in `JSON.stringify(view)`:
  - `prima della distribuzione nessuno vede schede né interpreti`
  - `ognuno vede solo i propri segreti`
  - `atti futuri e indizi non sbloccati non compaiono, nemmeno come numero`
  - `un indizio privato arriva solo ai destinatari, segnato private e senza elenco destinatari`
  - `un indizio ritirato scompare`
  - `colpevoli e soluzione compaiono solo a gioco concluso, anche al colpevole`
  - `la vista admin durante un voto non contiene le scelte`: solo `done` e `total`
  - `prima della rivelazione la vista admin non contiene le accuse`
  - `nessuna vista contiene tokenHashes`
  - `correct è vero indicando uno qualsiasi dei colpevoli`
  - `chi non ha personaggio vede introduzione, atti e indizi comuni, con request unavailable`
- [ ] **Step 2:** `npm run test:domain`. Atteso: FAIL.
- [ ] **Step 3:** Implementa costruendo ogni vista campo per campo, mai copiando la stanza e togliendo chiavi.
- [ ] **Step 4:** `npm run test:domain`. Atteso: PASS.
- [ ] **Step 5:** Commit `feat: viste filtrate per ruolo`.

### Task 7: Server, accesso

**Files:**
- Create: `src/server/room-object.ts`, `src/server/room-repository.ts`, `src/server/gate-object.ts`, `src/server/attempts.ts`, `src/server/credentials.ts`
- Modify: `src/server/index.ts`
- Test: `src/server/access.test.ts`

**Interfaces:**
- Produces, API JSON; gli errori sono `{ error: ErrorCode }`:

| Richiesta | Corpo | Risposta |
|---|---|---|
| `POST /api/rooms` | `{ password }` | 201 `{ code, token }` |
| `GET /api/rooms/:code` | | 200 `{ code }` oppure 404 |
| `POST /api/rooms/:code/admin` | `{ password }` | 200 `{ token }` |
| `POST /api/rooms/:code/players` | `{ name }` | 201 `{ token, rejoinCode }` |
| `POST /api/rooms/:code/rejoin` | `{ rejoinCode }` | 200 `{ token }` |

- Produces: `RoomRepository { exists(): boolean; load(): Room | null; save(room: Room): void; notesOf(playerId: string): Record<string, string>; saveNote(playerId: string, characterId: string, text: string): void; clear(): Promise<void> }`. La stanza è una riga JSON; gli appunti stanno in una tabella separata, così la riga resta sotto il limite di 2 MB.
- Produces: `newToken(): string` (32 byte casuali), `hashToken(token: string): Promise<string>`, `newRoomCode(): string`, `newRejoinCode(taken: ReadonlySet<string>): string`, `samePassword(a: string, b: string): Promise<boolean>` (confronto a tempo costante sugli hash).
- `GateObject` è unico, verifica la password organizzatore e conta gli errori. `attempts.ts` è puro: 20 errori per indirizzo IP in 15 minuti, poi 429 `too_many_attempts`. Il limite è ampio perché a cena tutti i telefoni condividono lo stesso IP.

- [ ] **Step 1:** Scrivi i test: password errata 401; creazione con codice che rispetta `/^[A-HJKMNP-Z2-9]{6}$/`; codice inesistente 404 senza creare tabelle; codice minuscolo accettato; ingresso, nome doppio 409; rientro con codice giusto; ventunesimo errore 429; token diversi a ogni accesso e tutti validi; corpo non JSON 400; password organizzatore non configurata 503 e mai accesso libero.
- [ ] **Step 2:** `npm run test:worker`. Atteso: FAIL.
- [ ] **Step 3:** Implementa. Se il codice generato esiste già, se ne genera un altro.
- [ ] **Step 4:** `npm run test:worker`. Atteso: PASS.
- [ ] **Step 5:** Commit `feat: creazione stanza e accesso`.

### Task 8: Server, gioco in diretta

**Files:**
- Modify: `src/server/room-object.ts`, `src/server/index.ts`, `src/shared/protocol.ts`
- Test: `src/server/live.test.ts`

**Interfaces:**
- Produces: `GET /api/rooms/:code/ws`. Il token non passa nell'indirizzo ma nel primo messaggio.

```ts
type ClientMessage =
  | { type: 'hello'; token: string }
  | { type: 'command'; id: string; command: Command }
  | { type: 'note'; characterId: string; text: string }
type ServerMessage =
  | { type: 'view'; view: PlayerView | AdminView }
  | { type: 'notes'; notes: Record<string, string> }
  | { type: 'ack'; id: string } | { type: 'reject'; id: string; error: ErrorCode }
```

- Codici di chiusura: 4401 token non valido, 4403 giocatore rimosso, 4410 stanza eliminata.
- Comando `room.delete`, gestito dal Durable Object: cancella l'archivio e chiude tutti con 4410.

- [ ] **Step 1:** Scrivi i test: nessun dato prima di `hello`; token errato chiude con 4401; un comando aggiorna tutti, ognuno con la propria vista; comando non valido riceve `reject` e la connessione resta aperta; `runDurableObjectAlarm` chiude il voto scaduto e avvisa tutti; dopo `evictDurableObject` stato e connessioni funzionano ancora; appunti privati ritrovati con un secondo token e mai inviati all'admin; giocatore rimosso chiuso con 4403; `online` si aggiorna alla disconnessione.
- [ ] **Step 2:** `npm run test:worker`. Atteso: FAIL.
- [ ] **Step 3:** Implementa con `ctx.acceptWebSocket` e ruolo in `serializeAttachment`. Per ogni messaggio: `expire`, `applyCommand`, salvataggio, `setAlarm(nextDeadline)`, invio delle viste. Il risultato di `expire` si salva anche se il comando è rifiutato. `ping`/`pong` con `setWebSocketAutoResponse`, che non risveglia l'oggetto.
- [ ] **Step 4:** `npm run test:worker`. Atteso: PASS.
- [ ] **Step 5:** Commit `feat: gioco in diretta`.

### Task 9: Connessione del client e sistema visivo

**Files:**
- Create: `src/client/services/api.ts`, `src/client/services/session.ts`, `src/client/services/room-connection.ts`, `src/client/hooks/useRoom.ts`, `src/client/hooks/useCountdown.ts`, `src/client/messages.ts`
- Create: `src/client/design/tokens.css`, `src/client/design/base.css`
- Create atoms: `Button`, `TextField`, `TextArea`, `Toggle`, `Select`, `Badge`, `Heading`, `Paper`, `WaxSeal`, `Prose`, `Candle`
- Create molecules: `Countdown`, `ConnectionBanner`, `ConfirmDialog`, `CodeField`, `ClueCard`, `ChoiceList`, `TallyBar`, `TabBar`
- Test: `room-connection.test.ts`, `useCountdown.test.ts`, `tokens.test.ts`, `ConfirmDialog.test.tsx`, `ChoiceList.test.tsx`

**Interfaces:**
- Produces: `useRoom(code: string, role: 'admin' | 'player'): { view; notes; status: 'connecting' | 'online' | 'offline' | 'denied' | 'removed' | 'deleted'; send(command: Command): Promise<void>; saveNote(characterId: string, text: string): void }`. `send` fallisce con `CommandError { code: ErrorCode }`.
- Produces: `useCountdown(endsAt: number | null, serverNow: number): number` (secondi interi, mai negativi), `errorMessage(code: ErrorCode): string` in italiano.
- Sessione in `localStorage`, chiave `cena:<ruolo>:<codice>`, così admin e giocatore convivono nello stesso browser.
- Token visivi: `--night #101a17`, `--night-raised #1a2723`, `--ivory #f1e8d3`, `--ink #241f1a`, `--brass #d1a34a`, `--wax #a62b22`, `--mist #b9c4bb`. Titoli in IM Fell English, testi in Source Sans 3, entrambi serviti dall'app con `@fontsource`.
- `--wax` si usa solo per votazioni, accuse e sigillo.
- Riferimento visivo approvato: `docs/design/tema-bozza.png` e `.html`.
- `Countdown` mostra i secondi e una candela che si consuma con il tempo: `Candle({ fraction: number })`, atomo decorativo con `aria-hidden`, `fraction` da 1 (intera) a 0 (consumata). Le viste con `endsAt` portano anche `duration` in secondi, per calcolare la frazione.

- [ ] **Step 1:** Scrivi i test: riconnessione dopo 1, 2, 4, 8 e al massimo 10 secondi; riconnessione immediata quando la pagina torna visibile; connessione dichiarata persa se `pong` non arriva in 10 secondi; comandi in attesa rifiutati alla caduta e mai rinviati da soli; nessuna riconnessione dopo 4401, 4403, 4410; conto alla rovescia corretto con orologio del telefono avanti di 5 minuti; contrasto di almeno 4,5 per ivory/night, mist/night, ink/ivory, ink/brass, ivory/wax; `ConfirmDialog` e `ChoiceList` usabili da tastiera e con nomi accessibili; `Candle` a metà tempo è alta metà.
- [ ] **Step 2:** `npm run test:client`. Atteso: FAIL.
- [ ] **Step 3:** Implementa. `Prose` mostra testo semplice con `white-space: pre-wrap`, mai HTML.
- [ ] **Step 4:** `npm run test:client`. Atteso: PASS.
- [ ] **Step 5:** Commit `feat: connessione e sistema visivo`.

### Task 10: Ingresso

**Files:**
- Create organisms `JoinForm`, `RejoinForm`, `OrganizerForm`; template `EntryTemplate`; pages `HomePage`, `CreateRoomPage`, `JoinPage`, `AdminLoginPage`; `src/client/router.tsx`
- Test: `JoinForm.test.tsx`, `JoinPage.test.tsx`

**Interfaces:**
- Percorsi: `/`, `/nuova`, `/s/:code`, `/s/:code/gioco`, `/s/:code/regia`, `/s/:code/regia/accesso`.
- Il QR code punta a `/s/:code`.

- [ ] **Step 1:** Scrivi i test: doppio tocco su "Entra" invia una sola richiesta; errore del server mostrato accanto al campo senza perdere il nome scritto; chi ha già una sessione valida passa direttamente al gioco; stanza inesistente mostra "Non troviamo questa stanza. Controlla il codice."; dopo l'ingresso si vede il codice di rientro con l'invito a segnarlo.
- [ ] **Step 2:** `npm run test:client`. Atteso: FAIL.
- [ ] **Step 3:** Implementa.
- [ ] **Step 4:** `npm run test:client`. Atteso: PASS.
- [ ] **Step 5:** Commit `feat: ingresso con codice e QR`.

### Task 11: Schermate del giocatore

**Files:**
- Create organisms `StoryFeed`, `SecretSheet`, `ClueList`, `SuspectNotebook`, `VoteRequestBar`, `VoteHistory`; template `PlayerTemplate`; page `PlayerPage`
- Test: un file per `SecretSheet`, `ClueList`, `SuspectNotebook`, `VoteRequestBar`

**Interfaces:**
- Consumes: `useRoom`, `PlayerView`.
- Sezioni in `TabBar`: Storia, Personaggio, Indizi, Sospettati. `VoteRequestBar` è visibile in tutte a gioco in corso.

- [ ] **Step 1:** Scrivi i test: la scheda è coperta all'apertura e si ricopre quando la pagina va in secondo piano; il testo con a capo, `è`, emoji e `<b>` appare alla lettera; un indizio nuovo ha l'etichetta "Nuovo" finché non si apre la sezione Indizi; un indizio privato mostra "Solo per te"; gli appunti si salvano 600 ms dopo l'ultima battuta e all'uscita dal campo; il pulsante di voto mostra "Chiedi una votazione", "Richiesta inviata al regista" o il tempo di attesa.
- [ ] **Step 2:** `npm run test:client`. Atteso: FAIL.
- [ ] **Step 3:** Implementa.
- [ ] **Step 4:** `npm run test:client`. Atteso: PASS.
- [ ] **Step 5:** Commit `feat: schermate del giocatore`.

### Task 12: Votazione, difesa, accusa e rivelazione sul telefono

**Files:**
- Create organisms `VoteOverlay`, `VoteResultOverlay`, `DefenseOverlay`, `AccusationOverlay`, `RevealPanel`; template `OverlayTemplate`
- Modify: `src/client/pages/PlayerPage`
- Test: un file per `VoteOverlay`, `DefenseOverlay`, `AccusationOverlay`, `RevealPanel`

- [ ] **Step 1:** Scrivi i test: il proprio personaggio e quelli non accusabili non sono tra le scelte; la scelta resta evidenziata e modificabile; chi non ha personaggio legge "Stai assistendo a questa votazione"; il risultato si chiude con un tocco e non ricompare al ricaricamento; chi si difende legge "Tocca a te: difenditi", gli altri il nome del personaggio; movente e arma sono facoltativi e sopravvivono a un aggiornamento in arrivo; la rivelazione mostra soluzione, colpevoli, accuse di tutti e chi ha indovinato.
- [ ] **Step 2:** `npm run test:client`. Atteso: FAIL.
- [ ] **Step 3:** Implementa. Il colore rosso ceralacca copre lo sfondo durante voto e accusa. Le animazioni rispettano `prefers-reduced-motion`.
- [ ] **Step 4:** `npm run test:client`. Atteso: PASS.
- [ ] **Step 5:** Commit `feat: votazioni e rivelazione sul telefono`.

### Task 13: Admin, storia

**Files:**
- Create: `src/client/hooks/useDraft.ts`; molecule `SaveStatus`; organisms `StoryBasicsEditor`, `CharacterEditor`, `ActEditor`, `ClueEditor`; template `AdminTemplate`; page `AdminPage`
- Test: `useDraft.test.ts`, `ClueEditor.test.tsx`, `CharacterEditor.test.tsx`

**Interfaces:**
- Produces: `useDraft<T>(remote: T, save: (value: T) => Promise<void>): { value: T; change(value: T): void; status: 'saved' | 'saving' | 'error' }`

- [ ] **Step 1:** Scrivi i test: salva 600 ms dopo l'ultima modifica; un aggiornamento in arrivo non sovrascrive una bozza non salvata, ma aggiorna un campo fermo; se il salvataggio fallisce il testo resta, lo stato è "Non salvato" e si ritenta al ritorno online; destinatari "Tutti" oppure personaggi scelti, con avviso se l'elenco è vuoto; eliminare chiede conferma e nomina l'elemento.
- [ ] **Step 2:** `npm run test:client`. Atteso: FAIL.
- [ ] **Step 3:** Implementa.
- [ ] **Step 4:** `npm run test:client`. Atteso: PASS.
- [ ] **Step 5:** Commit `feat: inserimento della storia`.

### Task 14: Admin, regia, giocatori e stanza

**Files:**
- Create organisms `ActControl`, `ClueBoard`, `ActivityControl`, `RosterTable`, `RoomShare`, `RoomSettings`
- Modify: `src/client/pages/AdminPage`
- Test: un file per `ActivityControl`, `ClueBoard`, `RosterTable`, `RoomSettings`

**Interfaces:**
- `RoomShare` usa `qrcode.react` e il menu di condivisione del telefono, con "Copia link" come alternativa.

- [ ] **Step 1:** Scrivi i test: la richiesta mostra il nome e i pulsanti "Avvia" e "Ignora" in ogni sezione dell'admin; durante un voto si vedono solo "3 di 8 hanno votato" e "Annulla"; dopo il voto "Avvia la difesa" e "Salta"; "Rivela la soluzione" chiede conferma; gli indizi dell'atto corrente sono in cima e l'indizio già sbloccato offre "Ritira"; assegnare un personaggio occupato chiede conferma e nomina chi lo perde; "Inizia" elenca giocatori senza personaggio, colpevole o soluzione mancanti e lascia proseguire; eliminare la stanza richiede di riscriverne il codice.
- [ ] **Step 2:** `npm run test:client`. Atteso: FAIL.
- [ ] **Step 3:** Implementa.
- [ ] **Step 4:** `npm run test:client`. Atteso: PASS.
- [ ] **Step 5:** Commit `feat: regia, giocatori e stanza`.

### Task 15: Serata completa e pubblicazione

**Files:**
- Create: `playwright.config.ts`, `e2e/serata.spec.ts`, `e2e/rientro.spec.ts`, `README.md`

- [ ] **Step 1:** Scrivi `serata.spec.ts`: admin su Chromium da computer, un giocatore con profilo iPhone su WebKit e due con profilo Android su Chromium. Percorso: creazione, storia, ingresso, assegnazione, inizio, indizio privato, votazione chiesta da un giocatore, difesa, accusa finale, rivelazione. Per ogni giocatore raccogli tutti i messaggi WebSocket e verifica che i segreti altrui non compaiano mai e la soluzione solo dopo la rivelazione.
- [ ] **Step 2:** Scrivi `rientro.spec.ts`: ricarica durante un voto e ritrova scelta e tempo residuo; connessione staccata durante un voto e riattaccata dopo la chiusura, con risultato visibile; rientro da un altro browser con il codice e appunti ritrovati.
- [ ] **Step 3:** Esegui `npm run e2e`, correggi ciò che emerge e ripeti fino al PASS.
- [ ] **Step 4:** Esegui in parallelo `typecheck`, `lint`, i tre gruppi di test e `build`. Atteso: tutto PASS.
- [ ] **Step 5:** Controlla le schermate a 360×640 e 390×844, più l'admin a 1280×800: niente scorrimento orizzontale né testi tagliati.
- [ ] **Step 6:** Scrivi il `README.md`: avvio in locale, struttura del codice, pubblicazione, guida rapida per l'admin.
- [ ] **Step 7:** Commit `test: serata completa`.
- [ ] **Step 8:** **Serve l'utente:** accesso con `npx wrangler login`, scelta della password con `npx wrangler secret put ORGANIZER_PASSWORD` e consenso alla pubblicazione. Poi `npm run deploy` e controllo di `/api/health` sull'indirizzo pubblico.
- [ ] **Step 9:** **Serve l'utente:** prova con un iPhone e un Android veri. Le correzioni passano prima del Task 16.

### Task 16: Rifiniture

**Files:**
- Create: `src/shared/story-file.ts`, organism `StoryTransfer`
- Modify: `src/domain/story.ts`, `src/domain/apply.ts`, `src/server/room-object.ts`, `src/client/pages/AdminPage`
- Test: `src/shared/story-file.test.ts`, `src/domain/story.test.ts`, `src/server/live.test.ts`, `StoryTransfer.test.tsx`

**Interfaces:**
- Produces: file JSON `{ format: 'cena-delitto', version: 1, story: Story }`; `parseStoryFile(text: string): Story | null`; comando admin `story.import {story}`.

- [ ] **Step 1:** Scrivi i test: esportare e importare restituisce la stessa storia; file estraneo o rovinato mostra "Questo file non contiene una storia valida." e non cambia nulla; importare solo in preparazione, altrimenti `wrong_phase`; l'importazione azzera assegnazioni e distribuzione; il file non contiene giocatori; una stanza ferma da 90 giorni si cancella con l'alarm, una ferma da 89 no; un alarm di gioco non cancella la stanza.
- [ ] **Step 2:** Esegui i tre gruppi di test in parallelo. Atteso: FAIL.
- [ ] **Step 3:** Implementa. L'alarm è il minore tra `nextDeadline(room)` e `updatedAt` più 90 giorni.
- [ ] **Step 4:** Esegui in parallelo tutti i controlli e `npm run e2e`. Atteso: PASS.
- [ ] **Step 5:** Commit `feat: esportazione, importazione e pulizia`. Nuova pubblicazione con il consenso dell'utente.
