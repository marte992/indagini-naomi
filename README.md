# Le indagini paranormali di Naomi

Gioco horror 3D di indagine paranormale, in prima persona, che si gioca nel browser.
Esplori al buio una casa infestata, raccogli le prove con bussola, termometro, radio, cenere e specchio, e capisci quale entità la abita.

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
