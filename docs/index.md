---
title: Manual de Brawlifics
lang: ca
---

**Català** · [Castellano](es/) · [English](en/)

# Com es juga a Brawlifics

Brawlifics és una cursa de matemàtiques. Cada jugador té un personatge en una pista.
Cada resposta correcta fa avançar el personatge una casella. El primer que arriba a la
bandera guanya.

El professor tria, per a cada sala, les **operacions** (sumes, restes, multiplicacions,
divisions i **canvis d'unitats**), el **nivell de dificultat** i la **llargada de la cursa**. Així el joc serveix per a nens de 5 anys i també per a l'ESO.

- **Joc:** <https://brawlifics.riusbarbera.family>
- **Gestió de sales (professor):** <https://brawlifics.riusbarbera.family/backoffice/>

A cada pàgina del joc hi ha el botó **Ajuda** (a dalt a la dreta). Obre aquest manual en l'idioma del joc.

**Idiomes:** el joc i el backoffice funcionen en **català**, **castellà** i **anglès**. Tria l'idioma
amb els botons **CA · ES · EN** (a dalt a la dreta). El joc recorda la tria. La primera vegada fa servir
l'idioma del navegador. Un enllaç també pot triar l'idioma: `/?lang=es`, `/backoffice/?lang=en`.

---

## Per al professor: preparar una partida

El backoffice té dues pestanyes: **Nova sala** (crear una sala) i **Sales** (les sales que ja
existeixen). La pestanya Sales mostra quantes sales hi ha, i un punt verd quan hi ha una cursa en marxa.
El backoffice recorda l'última pestanya, i pots obrir-ne una directament amb `/backoffice/#nova` o
`/backoffice/#sales`.

1. Obre el **backoffice**: `/backoffice/`.
2. A la pestanya **Nova sala**, escriu un nom per a la sala (només lletres i números, per exemple
   `classe1`). Si el deixes buit, el joc dona un número de 3 xifres. Dues sales no poden tenir el mateix nom.
3. Fes clic a l'**edat del jugador més petit**. El joc tria el perfil recomanat. Si vols, canvia
   les operacions, la dificultat o la llargada (mira la secció següent).
4. Mira **Així seran els reptes**: són exemples reals amb els valors que has triat.
5. Fes clic a **Crear la sala**. El backoffice passa a la pestanya **Sales** i mostra el **codi QR**
   de la sala nova: posa'l a la pantalla de la classe i els alumnes l'escanegen amb la tauleta.
   També pots copiar l'enllaç amb el botó <i>copia</i>, o tornar a obrir el QR amb el botó **QR**.
6. Espera que els jugadors entrin a la sala (màxim 6). Surten amb el seu personatge.
7. Fes clic a **Comença la cursa**. Durant la cursa, la sala mostra una barra de progrés per a cada jugador.
8. Al final, fes clic a **Neteja les acabades** per treure les sales acabades.

![Backoffice: nova sala amb el perfil per edat, les operacions, la dificultat i exemples de reptes](img/05-backoffice.png)

![Després de crear una sala: el codi QR per als alumnes](img/06b-qr.png)

![Pestanya Sales: sales amb els seus reptes, jugadors i barra de progrés](img/06-sales.png)

> Un cop la cursa comença, no pot entrar cap jugador nou a aquella sala.

### Reptes de la cursa: operacions, nivell i llargada

| Camp | Què fa |
|---|---|
| **Edat** (5 a 12+ anys) | Tria el perfil recomanat per a aquesta edat. |
| **Perfils** (targetes) | Cada targeta omple les operacions, la dificultat i la llargada. Si canvies un valor, surt **Personalitzat**. |
| **Operacions** | Sumes (+), restes (−), multiplicacions (×), divisions (÷) i unitats (⇄). Fes clic per activar o desactivar. Cal com a mínim una. |
| **Dificultat** | De ★ (molt fàcil) a ★★★★★ (molt difícil). A sota surt què vol dir per a cada operació triada. |
| **Llargada de la cursa** | Respostes correctes per guanyar: 5, 10, 15 o 20. Una cursa curta és millor per als petits. |

Les restes mai donen un resultat negatiu i les divisions sempre són exactes (sense residu).

**Canvis d'unitats (⇄):** el repte és, per exemple, `3 m = ? cm` o `2,5 km = ? m`. Hi ha unitats de
**longitud** (km, hm, dam, m, dm, cm, mm), **massa** (kg, hg, dag, g, dg, cg, mg), **capacitat**
(kl, hl, dal, l, dl, cl, ml) i **temps** (h, min, s). La resposta sempre és un nombre enter.

**Perfils recomanats per edat** (només un punt de partida, pots canviar els valors):

| Perfil | Edat | Operacions | Nivell | Llargada |
|---|---|---|---|---|
| Infantil 5 anys - 1r | 5-6 anys | + − | 1 | 5 |
| 2n - 3r de primària | 7-8 anys | + − × | 2 | 10 |
| 3r - 4t de primària | 8-9 anys | + − × ÷ ⇄ | 3 | 10 |
| 5è - 6è de primària | 10-11 anys | + − × ÷ ⇄ | 4 | 15 |
| ESO | 12 anys o més | + − × ÷ ⇄ | 5 | 15 |

**Què vol dir cada nivell:**

| Nivell | Sumes | Restes | Multiplicacions | Divisions | Unitats |
|---|---|---|---|---|---|
| 1 - Molt fàcil | resultat fins a 10 | números fins a 10 | taules del 2, 5 i 10 | dividir per 2, 5 o 10 | unitats veïnes: `3 m = ? dm` |
| 2 - Fàcil | resultat fins a 20 | números fins a 20 | taules de l'1 al 5 | dividir per 1 a 5 | m, cm, kg, g, l, ml, de gran a petita |
| 3 - Mitjà | números fins a 100 | números fins a 100 | totes les taules (fins al 10) | divisions de les taules | també hores, minuts i segons |
| 4 - Difícil | números fins a 1.000 | números fins a 1.000 | 2 xifres per 1 xifra | fins a 3 xifres entre 1 xifra | totes les unitats, en les dues direccions |
| 5 - Molt difícil | números fins a 10.000 | números fins a 10.000 | 2 xifres per 2 xifres | fins a 4 xifres entre 2 xifres | amb decimals: `2,5 km = ? m` |

> Consell: si a la sala hi ha nens d'edats diferents, posa l'edat del més petit. Així tothom
> pot respondre i la cursa és més igualada.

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

Veuràs **Esperant jugadors...** fins que el professor comenci la cursa. També veus els reptes
de la sala (operacions, nivell i quantes respostes cal per guanyar) i la llista dels jugadors
que ja són a la sala.

![Esperant jugadors, amb la llista de jugadors de la sala](img/04-esperant.png)

### 5. Respon els reptes

A la dreta surt un repte, només de les operacions que ha triat el professor (+, −, ×, ÷ o un canvi
d'unitats com `3 m = ? cm`). A sobre de la
pista veus els reptes de la sala: les operacions, les estrelles de dificultat i les respostes per guanyar.
Escriu el resultat i fes clic a **Enviar**.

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
- **Smoke test:** juga una partida sencera (crea una sala només amb ×, ÷ i unitats, nivell 1 i 5
  respostes, registra 2 jugadors, comprova la verificació humana, fa la cursa, comprova que
  els reptes respecten la sala i esborra la sala):

  ```bash
  uv run python scripts/smoke.py https://brawlifics.riusbarbera.family
  ```

- **API dels reptes:** `GET /api/challenges?lang=ca|es|en` (operacions, nivells, perfils),
  `GET /api/challenges/recommend?age=8` (perfil per edat),
  `GET /api/challenges/examples?operations=*,/&level=2` (exemples de reptes) i `POST /api/game` amb
  `{"game_id", "profile", "operations", "level", "track_length"}`. Tots els camps són opcionals;
  els valors que envies substitueixen els del perfil.
- **Captures del manual:** `scripts/screenshots.sh <url> <ca|es|en> <carpeta>` fa totes les captures
  d'un idioma (crea dues sales, juga una cursa i les esborra).
- **Desplegament:** mira `deploy/compose.yml`. El proxy invers envia `/` al backend
  (port 8000) i `/mqtt` al servidor MQTT (port 9001, amb *WebSockets*).
- Codi font: <https://github.com/oriolrius/brawlifics>
