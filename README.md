# Cena con delitto

Web app per giocare una cena con delitto. Chi organizza prepara la storia e dirige la serata; gli invitati entrano dal telefono con un codice o un QR, senza installare nulla.

## Guida per chi organizza

1. **Crea la stanza.** Dalla pagina iniziale scegli di creare una stanza e scrivi la password organizzatore.
2. **Inserisci la storia** nella sezione Storia: introduzione, personaggi con i loro segreti, atti, indizi e soluzione. Si salva da sola. Un indizio può essere per tutti o solo per alcuni personaggi.
3. **Invita** dalla sezione Stanza: mostra il QR, oppure condividi il link.
4. **Assegna i personaggi** dalla sezione Giocatori, man mano che gli amici entrano.
5. **Dirigi** dalla sezione Regia: distribuisci le buste, inizia la serata, passa da un atto all'altro e sblocca gli indizi. A ogni nuovo atto si chiude un sipario sui telefoni, ne annuncia il titolo e si riapre sulla Storia.
6. **Votazioni.** Un giocatore può chiederne una in qualunque momento e tu decidi se avviarla. Il più votato si difende a tempo, poi il gioco continua: nessuno viene eliminato.
7. **Colpo di scena.** Dalla Regia puoi spegnere le luci: lampo, tuono e schermo nero con la tua frase su tutti i telefoni, finché non riaccendi. Al buio prepara l'atto o l'indizio successivo: il sipario aspetta che torni la luce.
8. **Taccuino.** Ogni giocatore ha appunti privati: una pagina per le ipotesi, e per ogni personaggio note e un segno (innocente, in dubbio, colpevole) che ritrova accanto ai nomi quando si vota. Neanche tu li vedi.
9. **Finale.** Avvia l'accusa finale, aspetta le risposte e rivela la soluzione a tutti.

In fondo alla sezione Storia puoi scaricare una copia della storia e caricarla in un'altra stanza. Fallo prima della serata: una stanza ferma da 90 giorni viene cancellata.

La schermata iniziale aspetta un tocco perché i browser permettono l'audio solo dopo: quel tocco abilita anche i suoni della serata. I suoni si spengono in fondo alla sezione Storia per i giocatori, nella sezione Stanza per te.

Chi cambia telefono rientra col proprio codice di 6 cifre, visibile anche a te nella sezione Giocatori. Tu riapri le tue stanze dalla pagina iniziale, sul dispositivo con cui le hai create; da un altro scrivi il codice della stanza, scegli "Sono l'organizzatore" e metti la password. Segnati il codice: serve per ritrovare la stanza.

## Più organizzatori

La password impostata su Cloudflare è quella principale. Con quella, da "Organizzo io una cena" → "Altri organizzatori", puoi dare a un amico una password sua: crea le proprie stanze e riapre solo quelle. La password principale apre tutte le stanze, anche quelle degli altri, purché se ne conosca il codice.

## Avvio in locale

Serve Node 22.19 o successivo.

```bash
npm install
cp .dev.vars.example .dev.vars   # contiene la password organizzatore per le prove
npm run dev:server               # server, in un terminale
npm run dev                      # interfaccia, in un altro terminale
```

`npm run preview` costruisce l'app e la serve come in produzione, su un solo indirizzo.

## Controlli

| Comando | Cosa prova |
|---|---|
| `npm run typecheck`, `npm run lint` | tipi, stile e regole degli strati |
| `npm run test:domain` | regole del gioco |
| `npm run test:worker` | server, stanze e collegamenti in diretta |
| `npm run test:client` | interfaccia |
| `npm run build`, poi `npm run e2e` | una serata intera con browser veri, iPhone simulato compreso |

La prima volta, per l'ultimo servono i browser di prova: `npx playwright install chromium webkit`.

## Struttura

| Cartella | Responsabilità | Può importare |
|---|---|---|
| `src/shared` | tipi della storia, viste, messaggi | niente |
| `src/domain` | regole del gioco: funzioni pure, senza rete né orologio | `shared` |
| `src/server` | HTTP, WebSocket, archivio, credenziali | `domain`, `shared` |
| `src/client` | interfaccia React | `shared` |

L'interfaccia segue l'atomic design: `atoms`, `molecules`, `organisms`, `templates` in `src/client/components`, più `src/client/pages`. Ogni livello importa solo dai precedenti, ed ESLint segnala chi non lo fa.

Ogni stanza è un Durable Object di Cloudflare con il proprio archivio. Il server manda a ogni persona soltanto ciò che può sapere: segreti altrui, indizi non sbloccati e soluzione non arrivano mai al telefono di un giocatore prima del momento giusto.

Progetto e piano di lavoro sono in `docs/superpowers`.

## Pubblicazione

Serve un account Cloudflare gratuito.

```bash
npx wrangler login
npm run deploy
npx wrangler secret put ORGANIZER_PASSWORD
```

Se vuoi che Cloudflare pubblichi da solo a ogni aggiornamento di `main`, collega il repository al progetto `cena-con-delitto` già esistente (crearne uno nuovo farebbe un secondo sito) e in Settings → Build imposta `npm run build` come comando di build: la cartella `dist` non è nel repository.

Finché la password non è impostata, nessuno può creare stanze. Usane una lunga e non condividerla: chi la conosce può entrare nella regia di ogni stanza.
