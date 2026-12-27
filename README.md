# Le indagini paranormali di Naomi

Gioco horror 3D di indagine paranormale, in prima persona, che si gioca nel browser.
Esplori al buio una casa infestata, raccogli le prove con termometro, radio, cenere, lettore EMF, videocamera, lanterna delle stelle, lampada UV e libro spiritico, e capisci quale entità la abita.

## File

- `index.html`: tutto il gioco (grafica, logica, audio, interfaccia).
- `vendor/three.min.js`: il motore 3D (three.js r128, licenza MIT), incluso qui così il gioco non dipende da altri siti.

## Provarlo sul PC

Aprire `index.html` direttamente dal file non basta in tutti i browser: serve un piccolo server.
Dalla cartella del gioco:

```
npx serve .
```

poi apri l'indirizzo che compare (di solito http://localhost:3000).

## Online con Render (sito statico, gratuito)

1. Su GitHub crea un repository vuoto, per esempio `indagini-naomi`, e caricaci questi file.
2. Su https://render.com: **New** → **Static Site** → scegli il repository.
3. Imposta:
   - **Build Command**: `echo pronto`
   - **Publish Directory**: `.`
4. **Create Static Site**. Dopo un minuto in alto compare l'indirizzo, tipo `https://indagini-naomi.onrender.com`.

Un sito statico non si addormenta: si apre subito, da qualsiasi browser.

## Aggiornamenti

Ogni volta che le modifiche arrivano su GitHub, Render ripubblica il sito da solo in un paio di minuti.

## Giocare insieme: il server delle stanze

La cartella `server/` contiene un piccolo server che collega fino a 4 giocatori con un codice di 4 cifre.
Passa solo i messaggi della partita: non chiede nomi e non salva nulla.

Su Render: **New** → **Web Service** → stesso repository, poi:

- **Name**: `indagini-naomi-stanze` (il gioco cerca `https://indagini-naomi-stanze.onrender.com`; se il nome è occupato, cambia `NETURL` in `index.html`)
- **Root Directory**: `server`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Instance Type**: Free

Il piano gratuito si addormenta dopo un po' senza giocatori: la prima stanza può richiedere circa un minuto.
Se il gioco cambia indirizzo, aggiungi la variabile `ORIGINS` con il nuovo indirizzo.

Prova sul PC: in `server/` esegui `npm install`, `npm start` e, in un'altra finestra, `npm test`.

## Microfono e voce

Il microfono è facoltativo. Il gioco misura solo quanto forte e per quanto si parla, senza registrare e senza riconoscere le parole.
Tra i giocatori la voce viaggia con un collegamento diretto (WebRTC, con i server STUN di Google e Cloudflare per trovarsi). Se la rete non lo permette, passa dal server delle stanze a qualità ridotta.

## Suoni

`suoni/suoni.bin` contiene gli effetti ricavati da registrazioni libere di [BigSoundBank](https://bigsoundbank.com) (licenza "Free and Royalty Free", equivalente a CC0), tagliate ed elaborate per il gioco:
0243, 0319, 0376, 0490, 1501, 1640, 1664, 2107, 2109, 2195, 3205, 3211, 3256.
Se il file non si carica, il gioco usa i suoni generati dal browser.

## App da installare

Dal menu del gioco, «Installa app» lo aggiunge a computer e telefono (su iPhone: Condividi → Aggiungi alla schermata Home).

- `manifest.json`: nome, icona e schermo dell'app. Le icone sono in `icone/`.
- `sw.js`: salva il gioco sul dispositivo e lo fa partire anche senza internet. Con internet usa sempre l'ultima versione pubblicata.
- Se aggiungi un file che serve al gioco (modello, suono), mettilo anche nell'elenco `APPF` dentro `index.html`.
