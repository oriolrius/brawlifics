---
title: Manual de Brawlifics
lang: es
---

[Català](../) · **Castellano** · [English](../en/)

# Cómo se juega a Brawlifics

Brawlifics es una carrera de matemáticas. Cada jugador tiene un personaje en una pista.
Cada respuesta correcta hace avanzar al personaje una casilla. El primero que llega a la
bandera gana.

El profesor elige, para cada sala, las **operaciones** (sumas, restas, multiplicaciones,
divisiones y **cambios de unidades**), el **nivel de dificultad** y la **longitud de la carrera**.
Así el juego sirve para niños de 5 años y también para la ESO.

- **Juego:** <https://brawlifics.riusbarbera.family/?lang=es>
- **Gestión de salas (profesor):** <https://brawlifics.riusbarbera.family/backoffice/?lang=es>

En cada página del juego está el botón **Ayuda** (arriba a la derecha). Abre este manual en el idioma del juego.

**Idiomas:** el juego y el backoffice funcionan en **catalán**, **castellano** e **inglés**. Elige el idioma
con los botones **CA · ES · EN** (arriba a la derecha). El juego recuerda la elección. La primera vez usa
el idioma del navegador. Un enlace también puede elegir el idioma: `/?lang=es`, `/backoffice/?lang=en`.

---

## Para el profesor: preparar una partida

El backoffice tiene dos pestañas: **Nueva sala** (crear una sala) y **Salas** (las salas que ya
existen). La pestaña Salas muestra cuántas salas hay, y un punto verde cuando hay una carrera en marcha.
El backoffice recuerda la última pestaña, y puedes abrir una directamente con `/backoffice/#nova` o
`/backoffice/#sales`.

1. Abre el **backoffice**: `/backoffice/`.
2. En la pestaña **Nueva sala**, escribe un nombre para la sala (solo letras y números, por ejemplo
   `clase1`). Si lo dejas vacío, el juego da un número de 3 cifras. Dos salas no pueden tener el mismo nombre.
3. Haz clic en la **edad del jugador más pequeño**. El juego elige el perfil recomendado. Si quieres, cambia
   las operaciones, la dificultad o la longitud (mira la sección siguiente).
4. Mira **Así serán los retos**: son ejemplos reales con los valores que has elegido.
5. Haz clic en **Crear la sala**. El backoffice pasa a la pestaña **Salas** y muestra el **código QR**
   de la sala nueva: ponlo en la pantalla de la clase y los alumnos lo escanean con la tableta.
   También puedes copiar el enlace con el botón <i>copiar</i>, o volver a abrir el QR con el botón **QR**.
6. Espera a que los jugadores entren en la sala (máximo 6). Aparecen con su personaje.
7. Haz clic en **Empezar la carrera**. Durante la carrera, la sala muestra una barra de progreso para cada jugador.
8. Al final, haz clic en **Limpiar las terminadas** para quitar las salas terminadas.

![Backoffice: nueva sala con el perfil por edad, las operaciones, la dificultad y ejemplos de retos](img/05-backoffice.png)

![Después de crear una sala: el código QR para los alumnos](img/06b-qr.png)

![Pestaña Salas: salas con sus retos, jugadores y barra de progreso](img/06-sales.png)

> Cuando la carrera empieza, no puede entrar ningún jugador nuevo en esa sala.

### Retos de la carrera: operaciones, nivel y longitud

| Campo | Qué hace |
|---|---|
| **Edad** (5 a 12+ años) | Elige el perfil recomendado para esa edad. |
| **Perfiles** (tarjetas) | Cada tarjeta rellena las operaciones, la dificultad y la longitud. Si cambias un valor, aparece **Personalizado**. |
| **Operaciones** | Sumas (+), restas (−), multiplicaciones (×), divisiones (÷) y unidades (⇄). Haz clic para activar o desactivar. Hace falta al menos una. |
| **Dificultad** | De ★ (muy fácil) a ★★★★★ (muy difícil). Debajo aparece qué significa para cada operación elegida. |
| **Longitud de la carrera** | Respuestas correctas para ganar: 5, 10, 15 o 20. Una carrera corta es mejor para los pequeños. |

Las restas nunca dan un resultado negativo y las divisiones siempre son exactas (sin resto).

**Cambios de unidades (⇄):** el reto es, por ejemplo, `3 m = ? cm` o `2,5 km = ? m`. Hay unidades de
**longitud** (km, hm, dam, m, dm, cm, mm), **masa** (kg, hg, dag, g, dg, cg, mg), **capacidad**
(kl, hl, dal, l, dl, cl, ml) y **tiempo** (h, min, s). La respuesta siempre es un número entero.

**Perfiles recomendados por edad** (solo un punto de partida, puedes cambiar los valores):

| Perfil | Edad | Operaciones | Nivel | Longitud |
|---|---|---|---|---|
| Infantil 5 años - 1º | 5-6 años | + − | 1 | 5 |
| 2º - 3º de primaria | 7-8 años | + − × | 2 | 10 |
| 3º - 4º de primaria | 8-9 años | + − × ÷ ⇄ | 3 | 10 |
| 5º - 6º de primaria | 10-11 años | + − × ÷ ⇄ | 4 | 15 |
| ESO | 12 años o más | + − × ÷ ⇄ | 5 | 15 |

**Qué significa cada nivel:**

| Nivel | Sumas | Restas | Multiplicaciones | Divisiones | Unidades |
|---|---|---|---|---|---|
| 1 - Muy fácil | resultado hasta 10 | números hasta 10 | tablas del 2, 5 y 10 | dividir entre 2, 5 o 10 | unidades vecinas: `3 m = ? dm` |
| 2 - Fácil | resultado hasta 20 | números hasta 20 | tablas del 1 al 5 | dividir entre 1 y 5 | m, cm, kg, g, l, ml, de grande a pequeña |
| 3 - Medio | números hasta 100 | números hasta 100 | todas las tablas (hasta el 10) | divisiones de las tablas | también horas, minutos y segundos |
| 4 - Difícil | números hasta 1.000 | números hasta 1.000 | 2 cifras por 1 cifra | hasta 3 cifras entre 1 cifra | todas las unidades, en las dos direcciones |
| 5 - Muy difícil | números hasta 10.000 | números hasta 10.000 | 2 cifras por 2 cifras | hasta 4 cifras entre 2 cifras | con decimales: `2,5 km = ? m` |

> Consejo: si en la sala hay niños de edades diferentes, pon la edad del más pequeño. Así todos
> pueden responder y la carrera está más igualada.

---

## Para los jugadores

### 1. Entra en la sala

Abre el juego y escribe el **nombre de la sala** que te ha dado el profesor. Haz clic en **Entrar**.
Si tienes el enlace de la sala, ábrelo directamente.

![Página de inicio](img/01-inici.png)

### 2. Elige el personaje

Haz clic en el personaje que te guste. Después haz clic en **Seleccionar** (abajo del todo).
También puedes subir tu personaje: un archivo **GIF** de 5 MB como máximo.

![Galería de personajes](img/02-galeria.png)

### 3. Escribe tu nombre

Cuando el juego dice **¡Conectado!**, escribe tu nombre y haz clic en **Enviar**.
El nombre puede tener letras, números y espacios (máximo 20 caracteres).

![Ventana del nombre](img/03-nom.png)

### 4. Espera la salida

Verás **Esperando jugadores...** hasta que el profesor empiece la carrera. También ves los retos
de la sala (operaciones, nivel y cuántas respuestas hacen falta para ganar) y la lista de los jugadores
que ya están en la sala.

![Esperando jugadores, con la lista de jugadores de la sala](img/04-esperant.png)

### 5. Responde los retos

A la derecha aparece un reto, solo de las operaciones que ha elegido el profesor (+, −, ×, ÷ o un cambio
de unidades como `3 m = ? cm`). Encima de la pista ves los retos de la sala: las operaciones, las
estrellas de dificultad y las respuestas para ganar. Escribe el resultado y haz clic en **Enviar**.

- **Correcto:** tu personaje avanza y aparece un reto nuevo.
- **Incorrecto:** vuelve a intentarlo. No pierdes posiciones.

![La carrera](img/07-carrera.png)

### 6. Llega a la bandera

El primer jugador que llega a la bandera es el **campeón**. Los demás ven su posición final.

![Campeón](img/08-guanyador.png)

---

## Problemas frecuentes

| Lo que ves | Qué hacer |
|---|---|
| **Conectando con el servidor...** durante mucho tiempo | Comprueba la conexión a internet y vuelve a cargar la página. Si una red (escuela, empresa) bloquea las conexiones *WebSocket*, prueba con otra red. Si no funciona a nadie, avisa al administrador. |
| **No puedo conectar con el servidor del juego** | El juego sigue probando solo. Si no se conecta en un minuto, avisa al administrador. |
| **¡Esta sala no existe!** | Comprueba el nombre de la sala con el profesor. |
| **¡Partida iniciada!** | La carrera ya ha empezado. Espera a la próxima. |
| **¡Sala llena!** | La sala ya tiene 6 jugadores. Pide otra sala. |
| **Nombre no válido** | Usa solo letras, números y espacios. |
| **No hemos podido comprobar que eres una persona** | Vuelve a cargar la página. Si continúa, prueba con otro navegador. |

---

## Verificación humana (sin clics)

Para evitar robots, el navegador hace una pequeña prueba de cálculo (*proof-of-work*, compatible con
[ALTCHA](https://altcha.org)) cuando entras en el juego. No tienes que hacer nada: la prueba dura menos de un
segundo y no usa cookies ni servicios externos. La prueba es necesaria para registrar un jugador
y para subir un personaje.

---

## Para el administrador

- **Estado del servicio:** `GET /api/health` da `200` y `"mqtt": true` cuando el backend
  y el servidor MQTT funcionan.
- **Smoke test:** juega una partida entera (crea una sala solo con ×, ÷ y unidades, nivel 1 y 5
  respuestas, registra 2 jugadores, comprueba la verificación humana, hace la carrera, comprueba que
  los retos respetan la sala y borra la sala):

  ```bash
  uv run python scripts/smoke.py https://brawlifics.riusbarbera.family
  ```

- **API de los retos:** `GET /api/challenges?lang=ca|es|en` (operaciones, niveles, perfiles),
  `GET /api/challenges/recommend?age=8` (perfil por edad),
  `GET /api/challenges/examples?operations=*,/&level=2` (ejemplos de retos) y `POST /api/game` con
  `{"game_id", "profile", "operations", "level", "track_length"}`. Todos los campos son opcionales;
  los valores que envías sustituyen a los del perfil.
- **Capturas del manual:** `scripts/screenshots.sh <url> <ca|es|en> <carpeta>` hace todas las capturas
  de un idioma (crea dos salas, juega una carrera y las borra).
- **Despliegue:** mira `deploy/compose.yml`. El proxy inverso envía `/` al backend
  (puerto 8000) y `/mqtt` al servidor MQTT (puerto 9001, con *WebSockets*).
- Código fuente: <https://github.com/oriolrius/brawlifics>
