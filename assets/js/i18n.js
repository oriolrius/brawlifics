// Translations for the pages (Catalan, Spanish, English).
// Load this file first in <head>: it chooses the language, translates the
// elements with data-i18n* attributes when the DOM is ready, and gives I18N.t()
// to the other scripts.
//
//   <h2 data-i18n="game.waiting">…</h2>             -> textContent
//   <p data-i18n-html="bo.qr_hint">…</p>            -> innerHTML (trusted strings only)
//   <input data-i18n-placeholder="bo.name_ph">      -> placeholder
//   <button data-i18n-title="bo.delete_room">       -> title and aria-label
//   <html data-i18n-doc-title="bo.page_title">      -> document.title
//
// Language order: ?lang=xx in the URL, then the last choice (localStorage),
// then the browser languages, then Catalan.

const I18N = (() => {
  const LANGS = ["ca", "es", "en"];
  const NAMES = { ca: "Català", es: "Castellano", en: "English" };

  const DICT = {
    ca: {
      "common.help": "Ajuda",
      "common.help_title": "Com es juga?",
      "common.home": "Tornar a l'inici",
      "common.send": "Enviar",
      "common.name": "Nom",
      "common.position": "Posició",
      "common.room": "Sala",
      "common.answers_to_win": "Respostes per guanyar",
      "common.level_n": "Nivell {n}",
      "common.language": "Idioma",

      "index.page_title": "Brawlifics",
      "index.room_name": "Nom de la sala",
      "index.enter": "Entrar",
      "index.no_room": "No tens cap sala?",
      "index.create_room": "Crea-la al backoffice",

      "gallery.page_title": "Brawlifics · Personatges",
      "gallery.title": "Galeria de personatges",
      "gallery.upload_title": "Pujar nou personatge",
      "gallery.choose_file": "Seleccionar fitxer",
      "gallery.select": "Seleccionar",
      "gallery.err400": "Només es poden pujar fitxers GIF.",
      "gallery.err403": "No hem pogut comprovar que ets una persona. Torna-ho a provar.",
      "gallery.err409": "Ja hi ha un personatge amb aquest nom. Canvia el nom del fitxer.",
      "gallery.err413": "El fitxer és massa gran (màxim 5 MB).",
      "gallery.err": "Error en pujar el fitxer ({code}).",

      "game.page_title": "Brawlifics · Cursa",
      "game.name_question": "Com et dius?",
      "game.clear": "Esborra",
      "game.champion": "Campió!!!",
      "game.waiting": "Esperant jugadors...",
      "game.over": "Fi de la partida",
      "game.you_finished": "Has quedat el #",
      "game.race": "Carrera",
      "game.player": "Jugador",
      "game.challenge": "Repte",
      "game.registering": "Registrant jugador...",
      "game.started": "Partida iniciada!<br>Ja no es poden afegir jugadors.",
      "game.full": "Sala plena!",
      "game.human": "No hem pogut comprovar que ets una persona.<br>Torna a carregar la pàgina.",
      "game.bad_name": "Nom no vàlid.<br>Fes servir lletres, números i espais (màxim 20).",
      "game.no_room": "Aquesta sala no existeix!",
      "game.registered": "Jugador registrat!",
      "game.connecting": "Connectant al servidor...",
      "game.cant_connect": "No puc connectar amb el servidor del joc.<br>Segueixo provant...",
      "game.see_help": "Mira la {help}.",
      "game.help_page": "pàgina d'ajuda",
      "game.connected": "Connectat!",
      "game.correct": "Correcte!",
      "game.new_challenge": "Nou repte:",
      "game.incorrect": "Incorrecte!",
      "game.try_again": "Torna-ho a provar:",

      "bo.page_title": "Brawlifics · Sales de joc",
      "bo.sub": "Sales de joc",
      "bo.tab_new": "Nova sala",
      "bo.tab_rooms": "Sales",
      "bo.live": "Hi ha una cursa en marxa",
      "bo.step1": "Nom de la sala",
      "bo.name_ph": "per exemple classe3a (opcional)",
      "bo.step2": "Quants anys té el jugador més petit?",
      "bo.years": "anys",
      "bo.custom_badge": "Personalitzat: has canviat els valors del perfil",
      "bo.step3": "Operacions",
      "bo.step4": "Dificultat",
      "bo.step5": "Llargada de la cursa",
      "bo.answers": "respostes",
      "bo.preview": "Així seran els reptes",
      "bo.more_examples": "Altres exemples",
      "bo.create": "Crear la sala",
      "bo.cleanup": "Neteja les acabades",
      "bo.cleanup_title": "Treu les sales acabades",
      "bo.close_all": "Tanca-les totes",
      "bo.close_all_title": "Tanca totes les sales",
      "bo.empty": "Encara no hi ha cap sala.",
      "bo.create_one": "Crea una sala",
      "bo.qr_hint": "Sala creada! Mostra aquest codi als alumnes perquè hi entrin amb la tauleta.",
      "bo.close": "Tanca",
      "bo.confirm_default": "N'estàs segur?",
      "bo.cancel": "Cancel·la",
      "bo.yes": "Sí",
      "bo.status_waiting": "Esperant jugadors",
      "bo.status_playing": "En cursa",
      "bo.status_finished": "Acabada",
      "bo.custom": "Personalitzat",
      "bo.no_players": "Encara no ha entrat ningú",
      "bo.copy_link": "Copia l'enllaç",
      "bo.copy_prompt": "Copia l'enllaç:",
      "bo.show_qr": "Mostra el codi QR",
      "bo.need_player": "Cal com a mínim un jugador",
      "bo.start": "Comença la cursa",
      "bo.delete_room": "Esborra la sala",
      "bo.choose_op": "Tria com a mínim una operació.",
      "bo.dup_room": "Ja hi ha una sala amb aquest nom.",
      "bo.bad_values": "Valors no vàlids: {d}",
      "bo.catalog_err": "No s'han pogut carregar els reptes. Torna a carregar la pàgina.",
      "bo.confirm_delete": "Esborrar la sala {id}?",
      "bo.yes_delete": "Sí, esborra-la",
      "bo.confirm_cleanup": "Treure totes les sales acabades?",
      "bo.yes_cleanup": "Sí, neteja-les",
      "bo.confirm_close_all": "Tancar i esborrar TOTES les sales?",
      "bo.yes_close_all": "Sí, tanca-les totes",
      "bo.room_n": "Sala {id}",
      "bo.age": "Edat",
      "bo.profile": "Perfil",
    },

    es: {
      "common.help": "Ayuda",
      "common.help_title": "¿Cómo se juega?",
      "common.home": "Volver al inicio",
      "common.send": "Enviar",
      "common.name": "Nombre",
      "common.position": "Posición",
      "common.room": "Sala",
      "common.answers_to_win": "Respuestas para ganar",
      "common.level_n": "Nivel {n}",
      "common.language": "Idioma",

      "index.page_title": "Brawlifics",
      "index.room_name": "Nombre de la sala",
      "index.enter": "Entrar",
      "index.no_room": "¿No tienes ninguna sala?",
      "index.create_room": "Créala en el backoffice",

      "gallery.page_title": "Brawlifics · Personajes",
      "gallery.title": "Galería de personajes",
      "gallery.upload_title": "Subir nuevo personaje",
      "gallery.choose_file": "Seleccionar archivo",
      "gallery.select": "Seleccionar",
      "gallery.err400": "Solo se pueden subir archivos GIF.",
      "gallery.err403": "No hemos podido comprobar que eres una persona. Vuelve a intentarlo.",
      "gallery.err409": "Ya hay un personaje con este nombre. Cambia el nombre del archivo.",
      "gallery.err413": "El archivo es demasiado grande (máximo 5 MB).",
      "gallery.err": "Error al subir el archivo ({code}).",

      "game.page_title": "Brawlifics · Carrera",
      "game.name_question": "¿Cómo te llamas?",
      "game.clear": "Borrar",
      "game.champion": "¡¡¡Campeón!!!",
      "game.waiting": "Esperando jugadores...",
      "game.over": "Fin de la partida",
      "game.you_finished": "Has quedado en la posición #",
      "game.race": "Carrera",
      "game.player": "Jugador",
      "game.challenge": "Reto",
      "game.registering": "Registrando jugador...",
      "game.started": "¡Partida iniciada!<br>Ya no se pueden añadir jugadores.",
      "game.full": "¡Sala llena!",
      "game.human": "No hemos podido comprobar que eres una persona.<br>Vuelve a cargar la página.",
      "game.bad_name": "Nombre no válido.<br>Usa letras, números y espacios (máximo 20).",
      "game.no_room": "¡Esta sala no existe!",
      "game.registered": "¡Jugador registrado!",
      "game.connecting": "Conectando con el servidor...",
      "game.cant_connect": "No puedo conectar con el servidor del juego.<br>Sigo intentándolo...",
      "game.see_help": "Mira la {help}.",
      "game.help_page": "página de ayuda",
      "game.connected": "¡Conectado!",
      "game.correct": "¡Correcto!",
      "game.new_challenge": "Nuevo reto:",
      "game.incorrect": "¡Incorrecto!",
      "game.try_again": "Vuelve a intentarlo:",

      "bo.page_title": "Brawlifics · Salas de juego",
      "bo.sub": "Salas de juego",
      "bo.tab_new": "Nueva sala",
      "bo.tab_rooms": "Salas",
      "bo.live": "Hay una carrera en marcha",
      "bo.step1": "Nombre de la sala",
      "bo.name_ph": "por ejemplo clase3a (opcional)",
      "bo.step2": "¿Cuántos años tiene el jugador más pequeño?",
      "bo.years": "años",
      "bo.custom_badge": "Personalizado: has cambiado los valores del perfil",
      "bo.step3": "Operaciones",
      "bo.step4": "Dificultad",
      "bo.step5": "Longitud de la carrera",
      "bo.answers": "respuestas",
      "bo.preview": "Así serán los retos",
      "bo.more_examples": "Otros ejemplos",
      "bo.create": "Crear la sala",
      "bo.cleanup": "Limpiar las terminadas",
      "bo.cleanup_title": "Quita las salas terminadas",
      "bo.close_all": "Cerrarlas todas",
      "bo.close_all_title": "Cierra todas las salas",
      "bo.empty": "Todavía no hay ninguna sala.",
      "bo.create_one": "Crea una sala",
      "bo.qr_hint": "¡Sala creada! Enseña este código a los alumnos para que entren con la tableta.",
      "bo.close": "Cerrar",
      "bo.confirm_default": "¿Estás seguro?",
      "bo.cancel": "Cancelar",
      "bo.yes": "Sí",
      "bo.status_waiting": "Esperando jugadores",
      "bo.status_playing": "En carrera",
      "bo.status_finished": "Terminada",
      "bo.custom": "Personalizado",
      "bo.no_players": "Todavía no ha entrado nadie",
      "bo.copy_link": "Copiar el enlace",
      "bo.copy_prompt": "Copia el enlace:",
      "bo.show_qr": "Mostrar el código QR",
      "bo.need_player": "Hace falta al menos un jugador",
      "bo.start": "Empezar la carrera",
      "bo.delete_room": "Borrar la sala",
      "bo.choose_op": "Elige al menos una operación.",
      "bo.dup_room": "Ya hay una sala con este nombre.",
      "bo.bad_values": "Valores no válidos: {d}",
      "bo.catalog_err": "No se han podido cargar los retos. Vuelve a cargar la página.",
      "bo.confirm_delete": "¿Borrar la sala {id}?",
      "bo.yes_delete": "Sí, bórrala",
      "bo.confirm_cleanup": "¿Quitar todas las salas terminadas?",
      "bo.yes_cleanup": "Sí, límpialas",
      "bo.confirm_close_all": "¿Cerrar y borrar TODAS las salas?",
      "bo.yes_close_all": "Sí, ciérralas todas",
      "bo.room_n": "Sala {id}",
      "bo.age": "Edad",
      "bo.profile": "Perfil",
    },

    en: {
      "common.help": "Help",
      "common.help_title": "How to play?",
      "common.home": "Back to start",
      "common.send": "Send",
      "common.name": "Name",
      "common.position": "Position",
      "common.room": "Room",
      "common.answers_to_win": "Correct answers to win",
      "common.level_n": "Level {n}",
      "common.language": "Language",

      "index.page_title": "Brawlifics",
      "index.room_name": "Room name",
      "index.enter": "Enter",
      "index.no_room": "No room yet?",
      "index.create_room": "Create one in the backoffice",

      "gallery.page_title": "Brawlifics · Characters",
      "gallery.title": "Character gallery",
      "gallery.upload_title": "Upload a new character",
      "gallery.choose_file": "Choose a file",
      "gallery.select": "Select",
      "gallery.err400": "You can upload GIF files only.",
      "gallery.err403": "We could not check that you are a person. Try again.",
      "gallery.err409": "A character with this name exists. Change the file name.",
      "gallery.err413": "The file is too large (max 5 MB).",
      "gallery.err": "Error while uploading the file ({code}).",

      "game.page_title": "Brawlifics · Race",
      "game.name_question": "What is your name?",
      "game.clear": "Clear",
      "game.champion": "Champion!!!",
      "game.waiting": "Waiting for players...",
      "game.over": "Game over",
      "game.you_finished": "Your position: #",
      "game.race": "Race",
      "game.player": "Player",
      "game.challenge": "Challenge",
      "game.registering": "Registering the player...",
      "game.started": "The race has started!<br>No more players can join.",
      "game.full": "The room is full!",
      "game.human": "We could not check that you are a person.<br>Load the page again.",
      "game.bad_name": "Name not valid.<br>Use letters, numbers and spaces (max 20).",
      "game.no_room": "This room does not exist!",
      "game.registered": "Player registered!",
      "game.connecting": "Connecting to the server...",
      "game.cant_connect": "I cannot connect to the game server.<br>I keep trying...",
      "game.see_help": "See the {help}.",
      "game.help_page": "help page",
      "game.connected": "Connected!",
      "game.correct": "Correct!",
      "game.new_challenge": "New challenge:",
      "game.incorrect": "Wrong!",
      "game.try_again": "Try again:",

      "bo.page_title": "Brawlifics · Game rooms",
      "bo.sub": "Game rooms",
      "bo.tab_new": "New room",
      "bo.tab_rooms": "Rooms",
      "bo.live": "A race is running",
      "bo.step1": "Room name",
      "bo.name_ph": "for example class3a (optional)",
      "bo.step2": "How old is the youngest player?",
      "bo.years": "years",
      "bo.custom_badge": "Custom: you changed the values of the profile",
      "bo.step3": "Operations",
      "bo.step4": "Difficulty",
      "bo.step5": "Race length",
      "bo.answers": "answers",
      "bo.preview": "The challenges will look like this",
      "bo.more_examples": "More examples",
      "bo.create": "Create the room",
      "bo.cleanup": "Clean up finished",
      "bo.cleanup_title": "Remove the finished rooms",
      "bo.close_all": "Close all",
      "bo.close_all_title": "Close all the rooms",
      "bo.empty": "There are no rooms yet.",
      "bo.create_one": "Create a room",
      "bo.qr_hint": "Room created! Show this code to the students. They scan it with their tablets to join.",
      "bo.close": "Close",
      "bo.confirm_default": "Are you sure?",
      "bo.cancel": "Cancel",
      "bo.yes": "Yes",
      "bo.status_waiting": "Waiting for players",
      "bo.status_playing": "Racing",
      "bo.status_finished": "Finished",
      "bo.custom": "Custom",
      "bo.no_players": "Nobody has joined yet",
      "bo.copy_link": "Copy the link",
      "bo.copy_prompt": "Copy the link:",
      "bo.show_qr": "Show the QR code",
      "bo.need_player": "At least one player is necessary",
      "bo.start": "Start the race",
      "bo.delete_room": "Delete the room",
      "bo.choose_op": "Choose at least one operation.",
      "bo.dup_room": "A room with this name exists.",
      "bo.bad_values": "Values not valid: {d}",
      "bo.catalog_err": "Could not load the challenges. Load the page again.",
      "bo.confirm_delete": "Delete room {id}?",
      "bo.yes_delete": "Yes, delete it",
      "bo.confirm_cleanup": "Remove all the finished rooms?",
      "bo.yes_cleanup": "Yes, clean up",
      "bo.confirm_close_all": "Close and delete ALL the rooms?",
      "bo.yes_close_all": "Yes, close them all",
      "bo.room_n": "Room {id}",
      "bo.age": "Age",
      "bo.profile": "Profile",
    },
  };

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  function safeSet(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* private mode */ }
  }

  function detect() {
    const fromUrl = new URLSearchParams(location.search).get("lang");
    if (LANGS.includes(fromUrl)) {
      safeSet("lang", fromUrl);
      return fromUrl;
    }
    const stored = safeGet("lang");
    if (LANGS.includes(stored)) return stored;
    for (const l of navigator.languages || [navigator.language || ""]) {
      const base = String(l).toLowerCase().split("-")[0];
      if (LANGS.includes(base)) return base;
    }
    return "ca";
  }

  const lang = detect();
  document.documentElement.lang = lang;

  /** Translate a key; {name} placeholders come from vars. */
  function t(key, vars) {
    let s = (DICT[lang] && DICT[lang][key]) ?? DICT.ca[key] ?? key;
    if (vars) {
      s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
    }
    return s;
  }

  /** Translate every element with a data-i18n* attribute under root. */
  function apply(root = document) {
    root.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
    root.querySelectorAll("[data-i18n-html]").forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
    root.querySelectorAll("[data-i18n-placeholder]").forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
    root.querySelectorAll("[data-i18n-title]").forEach(el => {
      el.title = t(el.dataset.i18nTitle);
      el.setAttribute("aria-label", el.title);
    });
    const docTitle = document.documentElement.dataset.i18nDocTitle;
    if (docTitle) document.title = t(docTitle);
  }

  /** Change the language and load the page again. */
  function setLang(newLang) {
    if (!LANGS.includes(newLang) || newLang === lang) return;
    safeSet("lang", newLang);
    const url = new URL(location.href);
    url.searchParams.delete("lang");
    // Same URL (for example /backoffice/#nova): a href change only moves to the hash.
    if (url.toString() === location.href) location.reload();
    else location.replace(url.toString());
  }

  /** CA · ES · EN buttons. */
  function switcher() {
    const box = document.createElement("div");
    box.className = "lang-switch";
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", t("common.language"));
    LANGS.forEach(l => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = l.toUpperCase();
      b.title = NAMES[l];
      b.lang = l;
      b.setAttribute("aria-pressed", String(l === lang));
      if (l === lang) b.classList.add("active");
      b.addEventListener("click", () => setLang(l));
      box.appendChild(b);
    });
    return box;
  }

  // Runs before the page scripts' own DOMContentLoaded handlers (this file loads first).
  document.addEventListener("DOMContentLoaded", () => apply());

  return { LANGS, lang, t, apply, setLang, switcher };
})();
