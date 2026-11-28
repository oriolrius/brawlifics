---
title: Manual de Brawlifics
---

# Com es juga a Brawlifics

Brawlifics és una cursa de matemàtiques. Cada jugador té un personatge en una pista.
Cada resposta correcta fa avançar el personatge una casella. El primer que arriba a la
bandera guanya.

- **Joc:** <https://brawlifics.riusbarbera.family>
- **Gestió de sales (professor):** <https://brawlifics.riusbarbera.family/backoffice/>

A cada pàgina del joc hi ha el botó **Ajuda** (a dalt a la dreta). Obre aquest manual.

---

## Per al professor: preparar una partida

1. Obre el **backoffice**: `/backoffice/`.
2. Escriu un nom per a la sala (només lletres i números, per exemple `classe1`).
   Si el deixes buit, el joc dona un número de 3 xifres.
3. Fes clic a **Afegir Sala**.
4. Copia l'**enllaç de la sala** i dona'l als alumnes (o digues-los el nom de la sala).
5. Espera que els jugadors apareguin a la columna **Players** (màxim 6 per sala).
6. Fes clic al botó **▶** per començar la cursa.
7. Al final, fes clic a **Neteja Sales** per treure les sales acabades.

![Backoffice amb una sala i dos jugadors](img/05-backoffice.png)

> Un cop la cursa comença, no pot entrar cap jugador nou a aquella sala.

---

## Per als jugadors

### 1. Entra a la sala

Obre el joc i escriu el **nom de la sala** que t'ha donat el professor. Fes clic a **Entrar**.
Si tens l'enllaç de la sala, obre'l directament.

![Pàgina d'inici](img/01-inici.png)

### 2. Tria el personatge

Fes clic al personatge que t'agradi. Després fes clic a **Seleccionar** (a baix de tot).
També pots pujar el teu personatge: un fitxer **GIF** de 5 MB com a màxim.

![Galeria de personatges](img/02-galeria.png)

### 3. Escriu el teu nom

Quan el joc diu **Connectat!**, escriu el teu nom i fes clic a **Enviar**.
El nom pot tenir lletres, números i espais (màxim 20 caràcters).

![Finestra del nom](img/03-nom.png)

### 4. Espera la sortida

Veuràs **Esperant jugadors...** fins que el professor comenci la cursa. A sota surt la llista
dels jugadors que ja són a la sala.

![Esperant jugadors, amb la llista de jugadors de la sala](img/04-esperant.png)

### 5. Respon els reptes

A la dreta surt una operació (suma, resta, multiplicació o divisió). Escriu el resultat i
fes clic a **Enviar**.

- **Correcte:** el teu personatge avança i surt un repte nou.
- **Incorrecte:** torna-ho a provar. No perds posicions.

![La cursa](img/07-carrera.png)

### 6. Arriba a la bandera

El primer jugador que arriba a la bandera és el **campió**. Els altres veuen la seva posició final.

![Campió](img/08-guanyador.png)

---

## Problemes freqüents

| El que veus | Què fer |
|---|---|
| **Connectant al servidor...** durant molt de temps | Comprova la connexió a internet i torna a carregar la pàgina. Si una xarxa (escola, empresa) bloqueja les connexions *WebSocket*, prova amb una altra xarxa. Si no funciona a ningú, avisa l'administrador. |
| **No puc connectar amb el servidor del joc** | El joc continua provant sol. Si no es connecta en un minut, avisa l'administrador. |
| **Aquesta sala no existeix!** | Comprova el nom de la sala amb el professor. |
| **Partida iniciada!** | La cursa ja ha començat. Espera la propera. |
| **Sala plena!** | La sala ja té 6 jugadors. Demana una altra sala. |
| **Nom no vàlid** | Fes servir només lletres, números i espais. |
| **No hem pogut comprovar que ets una persona** | Torna a carregar la pàgina. Si continua, prova amb un altre navegador. |

---

## Verificació humana (sense clics)

Per evitar robots, el navegador fa una petita prova de càlcul (*proof-of-work*, compatible amb
[ALTCHA](https://altcha.org)) quan entres al joc. No has de fer res: la prova dura menys d'un
segon i no fa servir galetes ni serveis externs. La prova és necessària per registrar un jugador
i per pujar un personatge.

---

## Per a l'administrador

- **Estat del servei:** `GET /api/health` dona `200` i `"mqtt": true` quan el backend
  i el servidor MQTT funcionen.
- **Smoke test:** juga una partida sencera (crea una sala, registra 2 jugadors, comprova la
  verificació humana, fa la cursa i esborra la sala):

  ```bash
  uv run python scripts/smoke.py https://brawlifics.riusbarbera.family
  ```

- **Desplegament:** mira `deploy/compose.yml`. El proxy invers envia `/` al backend
  (port 8000) i `/mqtt` al servidor MQTT (port 9001, amb *WebSockets*).
- Codi font: <https://github.com/oriolrius/brawlifics>
