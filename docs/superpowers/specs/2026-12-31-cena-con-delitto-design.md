# Cena con delitto: progetto della web app

Data: 2026-12-31
Stato: approvato il 2026-12-31. Tema e requisiti di qualità del codice aggiunti dopo l'approvazione

Le voci segnate con **[proposta]** sono scelte di chi ha scritto il documento, non richieste del committente. Si possono cambiare.

## Perché

Un gruppo di amici organizza una cena con delitto e ha già la trama. Serve un'app per condurre la serata, che funzioni su Android e iPhone. Un organizzatore (admin) prepara la stanza e dirige il gioco. Gli invitati ricevono sul telefono personaggio e indizi, e votano chi accusare.

## Obiettivi

- Si entra in pochi secondi con codice o QR code, senza installare nulla.
- L'admin inserisce tutta la storia da una schermata dedicata e assegna i personaggi.
- Ognuno vede solo ciò che gli spetta.
- I giocatori possono chiedere una votazione a tempo in qualsiasi momento, non solo alla fine.
- Chi chiude il browser o cambia telefono ritrova tutto.

## Fuori dal progetto

- App negli store Apple e Google.
- Storie già pronte o generate dall'app.
- Chat tra giocatori: a tavola si parla di persona.
- **[proposta]** Immagini e audio negli indizi: la prima versione è solo testo.
- **[proposta]** Notifiche a telefono bloccato. Gli avvisi compaiono quando l'app è aperta.

## Cosa la farebbe fallire

- Un giocatore riesce a leggere segreti altrui o la soluzione, anche ispezionando i dati che arrivano al telefono.
- Qualcuno viene eliminato e si annoia per metà cena.
- L'app interrompe la cena invece di seguirne il ritmo.
- L'admin deve badare così tanto al telefono da non poter condurre la serata.

## Ruoli

- **Admin:** crea la stanza, inserisce la storia, dirige. Conosce la soluzione, quindi non gioca e non vota **[proposta, presentata e non contestata]**.
- **Giocatore:** ha un nome e, dopo l'assegnazione, un personaggio.

Un solo admin per stanza, che può usare più dispositivi insieme.

**Un personaggio a testa (deciso dal committente).** Ogni giocatore interpreta un solo personaggio e ogni personaggio ha al massimo un interprete. Non ci sono invitati investigatori né personaggi condivisi. Chi è entrato ma non ha ancora un personaggio vede introduzione, atti, personaggi pubblici e indizi comuni, ma non può chiedere votazioni, votare o accusare finché l'admin non gliene assegna uno.

## Accesso

- **Creare una stanza** richiede la "password organizzatore", unica per tutta l'app e impostata alla pubblicazione **[proposta]**. Evita che estranei creino stanze.
- La stanza ha un codice di 6 caratteri, senza caratteri ambigui (0/O, 1/I/L), e un QR code che apre direttamente l'ingresso.
- **L'admin rientra** da un altro dispositivo con codice stanza e password organizzatore.
- **Il giocatore entra** scrivendo il proprio nome. I nomi doppi nella stessa stanza sono rifiutati.
- Il telefono ricorda il giocatore. All'ingresso riceve anche un codice personale di rientro di 6 cifre, da usare su un altro telefono. L'admin può leggerlo nell'elenco giocatori.
- I tentativi errati di password e codici sono limitati.
- Si può entrare anche a gioco iniziato: l'admin vede il nuovo arrivato e gli assegna un personaggio.
- L'admin può rimuovere un giocatore. Il suo personaggio torna libero.

## La storia

L'admin la compila con un modulo a sezioni, salvato automaticamente. Può modificarla anche a gioco iniziato: chi vede quel contenuto riceve subito la versione aggiornata.

- **Titolo e introduzione:** visibili a tutti da quando entrano.
- **Personaggi:** per ognuno
  - nome e descrizione pubblica, visibili a tutti;
  - segreti, obiettivo e suggerimenti per il costume, visibili solo a chi lo interpreta;
  - "può essere accusato" (attivo di norma, da spegnere ad esempio per la vittima);
  - "è colpevole", visibile solo all'admin. I colpevoli possono essere più di uno.
- **Atti:** elenco ordinato, con titolo e testo mostrato a tutti quando l'atto comincia.
- **Indizi:** titolo, testo, atto a cui appartengono e destinatari (tutti, oppure uno o più personaggi).
- **Soluzione:** testo mostrato a tutti solo alla rivelazione finale.

Un colpevole scopre di esserlo solo se l'admin lo scrive nei suoi segreti. L'app non lo rivela da sola **[proposta]**.

La storia si può esportare in un file e importare in un'altra stanza **[proposta]**. L'importazione sostituisce la storia presente, chiede conferma ed è permessa solo prima dell'inizio.

## Fasi della stanza

1. **Preparazione.** I giocatori entrano, l'admin scrive la storia e assegna i personaggi. Può durare giorni. Ogni giocatore vede la propria scheda solo dopo che l'admin preme "Distribuisci i personaggi", così le prove di assegnazione non svelano segreti. Dopo la distribuzione, ogni nuova assegnazione è visibile subito.
2. **In corso.** L'admin preme "Inizia". Comincia il primo atto. L'app avvisa se ci sono giocatori senza personaggio, se manca un colpevole o se manca la soluzione, ma lascia proseguire. Se i personaggi non erano stati distribuiti, li distribuisce.
3. **Conclusa.** Dopo la rivelazione tutti possono rileggere la soluzione e i propri contenuti. Non si torna indietro.

Durante il gioco l'admin può:

- passare all'atto successivo, o tornare indietro in caso di errore;
- sbloccare ogni indizio singolarmente, in qualsiasi ordine, o ritirarlo se sbloccato per sbaglio;
- cambiare un'assegnazione. Il nuovo interprete vede tutto ciò che spetta al personaggio, il precedente non lo vede più.

Cambiare atto non sblocca indizi da solo: l'app mette in evidenza quelli dell'atto corrente e l'admin decide quando.

## Votazione

1. Un giocatore con personaggio preme **"Chiedi una votazione"**. Può farlo in qualsiasi momento della fase "In corso". Anche l'admin può avviarne una direttamente.
2. L'admin vede chi l'ha chiesta e sceglie **Avvia** o **Ignora**. Può esserci una sola richiesta in attesa. Se viene ignorata, il richiedente riceve un avviso discreto e può chiederla di nuovo dopo 2 minuti **[proposta]**.
3. Su tutti i telefoni compare la votazione a schermo intero, con lo stesso conto alla rovescia. La durata è 60 secondi, modificabile dall'admin tra 30 secondi e 5 minuti.
4. Ognuno sceglie un personaggio accusabile diverso dal proprio. Può cambiare idea fino alla chiusura.
5. La votazione si chiude allo scadere, oppure quando hanno votato tutti i giocatori con personaggio. Chi non vota conta come astenuto. Chi è scollegato non blocca nulla, perché il tempo scade comunque.
6. Tutti vedono quanti voti ha ricevuto ciascun personaggio. Non si vede chi ha votato chi, nemmeno l'admin **[proposta]**.
7. **Difesa:** il personaggio più votato ha 60 secondi (stesso intervallo regolabile) per discolparsi davanti a tutti, con il timer su ogni telefono. L'admin avvia la difesa, può chiuderla prima o saltarla. In caso di parità si difendono tutti i più votati, uno dopo l'altro.
8. Il gioco riprende. Nessuno viene eliminato e tutti mantengono il diritto di voto.

Se nessuno vota, o il più votato non ha un interprete, non c'è difesa. L'admin può annullare una votazione in corso. Non possono esserci due votazioni insieme. I risultati passati restano consultabili da tutti.

## Accusa finale

L'admin la avvia quando vuole. Durata proposta: 3 minuti, regolabile tra 1 e 10.

- Ogni giocatore con personaggio sceglie il colpevole tra i personaggi accusabili, escluso il proprio, e può scrivere movente e arma in testo libero.
- Anche qui si può cambiare risposta fino alla chiusura, e la chiusura è anticipata quando tutti i giocatori con personaggio hanno premuto "Conferma".
- Alla chiusura l'app dice solo che le accuse sono state raccolte. L'admin preme **"Rivela la soluzione"** quando è il momento.
- Alla rivelazione compaiono la soluzione, i colpevoli, le accuse di tutti e chi ha indovinato. Ha indovinato chi ha indicato uno dei colpevoli. Movente e arma si leggono insieme ma non danno punti **[proposta]**.

L'accusa finale non prevede difesa. L'admin può annullarla e rifarla prima della rivelazione.

## Schermate

**Giocatore**, barra in basso con quattro sezioni:

- **Storia:** introduzione, atto corrente e atti passati. Quando comincia un atto un sipario copre lo schermo, ne annuncia il titolo e si riapre qui; tornare a un atto precedente non lo ripete.
- **Personaggio:** la propria scheda privata, coperta finché non si tocca "Mostra", per proteggerla dagli sguardi dei vicini **[proposta]**.
- **Indizi:** quelli ricevuti, con i nuovi in evidenza. Gli indizi privati sono distinti da quelli comuni.
- **Taccuino:** una pagina libera per le ipotesi e l'elenco dei personaggi con descrizione pubblica, interprete, appunti privati e un segno (innocente, in dubbio, colpevole) che ricompare accanto ai nomi nel voto e nell'accusa finale. Durante l'accusa gli appunti si possono rileggere. Gli appunti si ritrovano anche cambiando telefono e l'admin non li vede.

"Chiedi una votazione" è sempre raggiungibile. Votazione, difesa e accusa finale coprono le altre schermate.

**Admin**, pensato per funzionare bene sia da telefono sia da computer:

- **Regia:** atto corrente, indizi da sbloccare, richieste di votazione, comandi di voto e accusa finale. È la schermata della serata.
- **Giocatori:** chi è entrato, chi è collegato, assegnazioni, codici di rientro.
- **Storia:** il modulo di inserimento, comodo soprattutto da computer.
- **Stanza:** codice, QR code da mostrare o condividere, durate, esportazione, eliminazione della stanza.

**Aspetto (approvato, vedi `docs/design/tema-bozza.png`): "dossier a lume di candela".** Sfondo verde-nero molto scuro, che non abbaglia a luci basse. Scheda segreta e indizi appaiono come fogli avorio con testo scuro; la scheda è chiusa da un sigillo di ceralacca che si tocca per aprirla. Due soli accenti: ottone per i pulsanti, rosso ceralacca riservato a votazioni e accuse. Un carattere con le grazie per titoli e nomi, uno semplice e grande per i testi. Il pannello admin usa gli stessi colori in versione più sobria. Durante votazioni, difesa e accusa finale una candela si consuma insieme al tempo. Colori e caratteri sono definiti in un solo punto, per adattarli all'ambientazione della storia. Tutto in italiano.

## Vincoli

- Costo zero sul piano gratuito di Cloudflare.
- Fino a 30 giocatori per stanza **[proposta]**.
- Versioni recenti di Safari su iPhone e Chrome su Android.
- Se cade la connessione, l'app lo segnala, si ricollega da sola e recupera lo stato aggiornato.
- Timer unico tenuto dal server: un telefono con l'orologio sbagliato mostra comunque il tempo corretto.
- Un voto arrivato dopo la chiusura è rifiutato.
- Le stanze inattive da 90 giorni si cancellano da sole **[proposta]**.

## Approcci valutati

1. **Server con stanza persistente su Cloudflare (scelto dal committente).** Gratis per questo uso, un unico timer, segreti filtrati sul server, dati conservati per settimane. Contro: richiede un account e lega l'app al servizio.
2. **Database online (Supabase).** Diffuso e con pannello dati. Contro: il piano gratuito va in pausa dopo una settimana di inattività, e la segretezza dipende da regole di accesso facili da sbagliare.
3. **PC di casa sul Wi-Fi.** Nessun account e nessun bisogno di internet. Contro: niente accesso nei giorni prima, e il gioco dipende da un PC acceso.

## Come si costruisce

Decisione del committente: web app, su Cloudflare. Il resto è **[proposta]**:

- TypeScript ovunque, un solo progetto e un solo indirizzo per admin e giocatori.
- Cloudflare Workers, con un Durable Object con archivio SQLite per ogni stanza.
- Aggiornamenti immediati via WebSocket con ibernazione, per restare nel piano gratuito. Timer gestiti con gli alarm del Durable Object.
- Interfaccia in React con Vite.
- **Regola di sicurezza centrale:** il server costruisce per ogni persona una vista con solo ciò che può vedere. Contenuti non sbloccati, segreti altrui, colpevoli e soluzione non vengono mai inviati a un giocatore prima del dovuto, nemmeno nascosti nella pagina.
- Le regole del gioco sono separate dalla rete, per provarle in automatico. I test coprono almeno: cosa vede ciascun ruolo in ogni fase, chiusura delle votazioni, parità, voti in ritardo, rientro.

**Qualità del codice (richiesta dal committente):** codice ben strutturato secondo l'ingegneria del software e interfaccia organizzata con l'atomic design (atomi, molecole, organismi, template, pagine).

## Ordine dei lavori

La data della cena non è stata comunicata, quindi si procede per tappe **[proposta]**:

1. **Essenziale, da mettere online appena pronto:** stanza e ingresso, inserimento della storia, assegnazione, atti e indizi, votazione con difesa, accusa finale e rivelazione, rientro dei giocatori.
2. **Prova con telefoni veri**, Android e iPhone, e correzioni.
3. **Rifiniture:** esportazione e importazione della storia, cancellazione automatica delle stanze, cura grafica.

## A discrezione di chi costruisce

Struttura del codice, formato dei messaggi, dettagli grafici, testi dei pulsanti, formato del file esportato, librerie minori come quella per il QR code.

## È finito quando

- Con un telefono Android, un iPhone e un computer come admin si gioca una serata completa: creazione, storia, ingresso, assegnazione, indizi, votazione chiesta da un giocatore con difesa, accusa finale, rivelazione.
- Chiudere e riaprire il browser in qualsiasi fase, votazione compresa, riporta allo stesso punto.
- L'esame dei dati ricevuti da un telefono non mostra nulla che quel giocatore non debba sapere.
