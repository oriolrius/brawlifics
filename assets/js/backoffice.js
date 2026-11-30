// Brawlifics backoffice: create rooms with their challenge settings, follow and start them.

const PROFILE_ICONS = { "p5-1r": "🐣", "2n-3r": "🧒", "3r-4t": "🎒", "5e-6e": "🚀", "eso": "🎓" };
const AGES = [5, 6, 7, 8, 9, 10, 11, 12];
const STATUS = {
  waiting: { key: "bo.status_waiting", icon: "fa-hourglass-half" },
  playing: { key: "bo.status_playing", icon: "fa-person-running" },
  finished: { key: "bo.status_finished", icon: "fa-trophy" },
};

function get_config() {
  const xhr = new XMLHttpRequest();
  xhr.open('GET', '/api/config', false); // false for synchronous
  xhr.send(null);
  if (xhr.status === 200) {
    return JSON.parse(xhr.responseText);
  }
  throw new Error(`HTTP error! status: ${xhr.status}`);
}

/** Escape text for innerHTML. */
function esc(text) {
  return String(text).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/**
 * Ask for confirmation with the game modal.
 * ldcover takes the modal out of the page until it opens, so we keep a reference
 * to the text element (document.confirmText) from before ldcover starts.
 */
function confirmAction(text, okLabel = I18N.t('bo.yes')) {
  document.confirmText.textContent = text;
  document.confirmOk.innerHTML = `<i class="fa-solid fa-check"></i> ${esc(okLabel)}`;
  return document.ldcv.get().then(ret => ret == 1);
}

document.addEventListener('DOMContentLoaded', () => {
  document.config = get_config();
  document.confirmText = document.getElementById('confirm-text');
  document.confirmOk = document.querySelector('#confirm-modal .button.ok');
  document.ldcv = new ldcover({ root: "#confirm-modal" });
  document.games = {};

  const form = document.getElementById('add-room-form');
  const nameInput = form.querySelector('.name');
  // Room names go into URLs and MQTT topics: letters and numbers only.
  nameInput.addEventListener('input', () => {
    const clean = nameInput.value.replace(/[^a-zA-Z0-9]/g, '');
    if (clean !== nameInput.value) nameInput.value = clean;
  });

  setupTabs();
  setupChallengeSettings();
  form.addEventListener('submit', handleFormSubmit);
  document.getElementById('cleanup-button').addEventListener('click', handleCleanup);
  document.getElementById('close-all-button').addEventListener('click', handleCloseAll);
  document.getElementById('qr-close').addEventListener('click', closeQr);
  document.getElementById('qr-overlay').addEventListener('click', e => {
    if (e.target.id === 'qr-overlay') closeQr();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeQr(); });

  // Live updates: players join, positions change, status changes.
  document.client = mqtt.connect(Brawlifics.mqttUrl(document.config), {
    clean: true,
    clientId: "bo-" + Math.random().toString(36).substring(2, 10),
    protocolVersion: 4,
    connectTimeout: 10 * 1000,
    reconnectPeriod: 2000
  });
  document.client.on('connect', () => {
    document.client.subscribe("brawlifics/game/+/status");
    document.client.subscribe("brawlifics/game/+/players");
  });
  document.client.on('message', (topic, message) => {
    const parts = topic.split('/');
    const gameId = parts[2];
    if (parts[3] === 'players') {
      renderRoom(JSON.parse(message.toString()));
    } else if (parts[3] === 'status' && document.games[gameId]) {
      document.games[gameId].status = message.toString();
      renderRoom(document.games[gameId]);
    }
  });
});

/* ------------------------------------------------------------------ */
/* Tabs: "Nova sala" and "Sales"                                       */
/* ------------------------------------------------------------------ */

const TAB_HASH = { new: '#nova', rooms: '#sales' };

function storedTab() {
  try { return localStorage.getItem('bo-tab'); } catch (e) { return null; }
}

function tabFromHash() {
  return Object.keys(TAB_HASH).find(k => TAB_HASH[k] === window.location.hash) || null;
}

function setupTabs() {
  const tabs = [...document.querySelectorAll('.bo-tab')];
  tabs.forEach(tab => {
    tab.addEventListener('click', () => showTab(tab.dataset.tab));
    tab.addEventListener('keydown', e => {
      // Left/right arrows move between the tabs (WAI-ARIA tabs pattern).
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const next = tabs[(tabs.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      showTab(next.dataset.tab);
      next.focus();
    });
  });
  document.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => showTab(b.dataset.goto)));
  window.addEventListener('hashchange', () => { const t = tabFromHash(); if (t) showTab(t); });
  // The hash wins; then the last tab used; the rooms tab when rooms exist is decided in fetchRooms().
  showTab(tabFromHash() || storedTab() || 'new');
}

function showTab(name) {
  document.querySelectorAll('.bo-tab').forEach(tab => {
    const on = tab.dataset.tab === name;
    tab.classList.toggle('active', on);
    tab.setAttribute('aria-selected', on);
    tab.tabIndex = on ? 0 : -1;
  });
  document.querySelectorAll('.bo-panel').forEach(panel => {
    panel.hidden = panel.id !== `panel-${name}`;
  });
  if (window.location.hash !== TAB_HASH[name]) {
    history.replaceState(null, '', TAB_HASH[name]);
  }
  try { localStorage.setItem('bo-tab', name); } catch (e) { /* private mode */ }
  document.currentTab = name;
}

/* ------------------------------------------------------------------ */
/* New room form                                                       */
/* ------------------------------------------------------------------ */

const form_state = { profile: null, operations: [], level: 3, track_length: 10 };

function setupChallengeSettings() {
  fetch(`/api/challenges?lang=${I18N.lang}`)
    .then(response => response.json())
    .then(catalog => {
      document.challengeCatalog = catalog;
      buildAges();
      buildProfiles(catalog);
      buildOperations(catalog);
      buildLevels(catalog);
      buildLengths(catalog);
      document.getElementById('more-examples').addEventListener('click', updateExamples);
      applyProfile(catalog.default_profile);
      fetchRooms();
    })
    .catch(error => {
      fetchRooms();
      console.error('Error loading challenge catalog:', error);
      document.getElementById('settings-error').textContent = I18N.t('bo.catalog_err');
    });
}

function chip(className, html, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  b.innerHTML = html;
  b.addEventListener('click', onClick);
  return b;
}

function buildAges() {
  const box = document.getElementById('ages');
  AGES.forEach(age => {
    const label = age === 12 ? '12+' : `${age}`;
    const b = chip('age-chip', `${label}<small>${I18N.t('bo.years')}</small>`, () => onAgeChosen(age));
    b.dataset.age = age;
    box.appendChild(b);
  });
}

function buildProfiles(catalog) {
  const box = document.getElementById('profiles');
  catalog.profiles.forEach(p => {
    const signs = catalog.operations.filter(o => p.operations.includes(o.op))
      .map(o => `<span class="op-dot op-${opClass(o.op)}">${o.sign}</span>`).join('');
    const b = chip('profile-card', `
      <span class="profile-icon">${PROFILE_ICONS[p.id] || '⭐'}</span>
      <span class="profile-name">${esc(p.name)}</span>
      <span class="profile-ages">${esc(p.ages)}</span>
      <span class="profile-ops">${signs}</span>
      <span class="profile-meta">${stars(p.level)} · ${p.track_length} <i class="fa-solid fa-flag-checkered"></i></span>`,
      () => applyProfile(p.id));
    b.dataset.profile = p.id;
    b.setAttribute('role', 'radio');
    box.appendChild(b);
  });
}

function buildOperations(catalog) {
  const box = document.getElementById('operations');
  catalog.operations.forEach(o => {
    const b = chip(`op-tile op-${opClass(o.op)}`, `<span class="op-sign">${o.sign}</span><span class="op-name">${esc(o.name)}</span>`, () => {
      const ops = new Set(form_state.operations);
      ops.has(o.op) ? ops.delete(o.op) : ops.add(o.op);
      form_state.operations = catalog.operations.map(x => x.op).filter(op => ops.has(op));
      onSettingsEdited();
    });
    b.dataset.op = o.op;
    b.setAttribute('aria-pressed', 'false');
    box.appendChild(b);
  });
}

function buildLevels(catalog) {
  const box = document.getElementById('levels');
  catalog.levels.forEach(l => {
    const b = chip(`level-btn level-${l.level}`, `<span class="level-stars">${stars(l.level)}</span><span class="level-name">${esc(l.name)}</span>`, () => {
      form_state.level = l.level;
      onSettingsEdited();
    });
    b.dataset.level = l.level;
    b.setAttribute('role', 'radio');
    box.appendChild(b);
  });
}

function buildLengths(catalog) {
  const box = document.getElementById('lengths');
  catalog.track_lengths.forEach(n => {
    const b = chip('length-pill', `<b>${n}</b> ${I18N.t('bo.answers')}<span class="length-track">${'<i></i>'.repeat(n / 5)}</span>`, () => {
      form_state.track_length = n;
      onSettingsEdited();
    });
    b.dataset.length = n;
    b.setAttribute('role', 'radio');
    box.appendChild(b);
  });
}

function opClass(op) {
  return { "+": "add", "-": "sub", "*": "mul", "/": "div", "u": "unit" }[op];
}

function stars(level) {
  return '★'.repeat(level) + '<span class="star-off">' + '★'.repeat(5 - level) + '</span>';
}

/** Put the values of a profile in the form. */
function applyProfile(id) {
  const p = document.challengeCatalog.profiles.find(x => x.id === id);
  if (!p) return;
  Object.assign(form_state, { profile: p.id, operations: [...p.operations], level: p.level, track_length: p.track_length });
  refreshForm();
}

/** The teacher changed a value: keep the profile only when all values still match one. */
function onSettingsEdited() {
  const match = document.challengeCatalog.profiles.find(p =>
    p.level === form_state.level && p.track_length === form_state.track_length &&
    p.operations.join() === form_state.operations.join());
  form_state.profile = match ? match.id : null;
  refreshForm();
}

/** Recommend a profile for the age of the youngest player. */
function onAgeChosen(age) {
  document.querySelectorAll('.age-chip').forEach(b => b.classList.toggle('selected', +b.dataset.age === age));
  fetch(`/api/challenges/recommend?age=${age}`)
    .then(response => response.json())
    .then(p => applyProfile(p.id))
    .catch(error => console.error('Error recommending a profile:', error));
}

function refreshForm() {
  const s = form_state;
  const catalog = document.challengeCatalog;
  document.querySelectorAll('.profile-card').forEach(b => {
    const on = b.dataset.profile === s.profile;
    b.classList.toggle('selected', on);
    b.setAttribute('aria-checked', on);
  });
  document.getElementById('custom-badge').hidden = s.profile !== null;
  document.querySelectorAll('.op-tile').forEach(b => {
    const on = s.operations.includes(b.dataset.op);
    b.classList.toggle('selected', on);
    b.setAttribute('aria-pressed', on);
  });
  document.querySelectorAll('.level-btn').forEach(b => {
    const on = +b.dataset.level === s.level;
    b.classList.toggle('selected', on);
    b.setAttribute('aria-checked', on);
  });
  document.querySelectorAll('.length-pill').forEach(b => {
    const on = +b.dataset.length === s.track_length;
    b.classList.toggle('selected', on);
    b.setAttribute('aria-checked', on);
  });

  const info = catalog.levels.find(l => l.level === s.level);
  const list = document.getElementById('level-details');
  list.innerHTML = '';
  catalog.operations.filter(o => s.operations.includes(o.op)).forEach(o => {
    const item = document.createElement('li');
    item.innerHTML = `<span class="op-dot op-${opClass(o.op)}">${o.sign}</span> ${esc(info[o.op])}`;
    list.appendChild(item);
  });
  document.getElementById('settings-error').textContent =
    s.operations.length === 0 ? I18N.t('bo.choose_op') : '';
  updateExamples();
}

/** Example challenges from the real generator. */
function updateExamples() {
  const box = document.getElementById('examples');
  const s = form_state;
  if (s.operations.length === 0) {
    box.innerHTML = '<span class="example empty">?</span>';
    return;
  }
  const ops = encodeURIComponent(s.operations.join(','));
  fetch(`/api/challenges/examples?operations=${ops}&level=${s.level}&n=6`)
    .then(response => response.json())
    .then(data => {
      box.innerHTML = data.examples.map(e => `<span class="example">${esc(Brawlifics.prettyChallenge(e))}</span>`).join('');
    })
    .catch(() => { box.innerHTML = ''; });
}

function handleFormSubmit(event) {
  event.preventDefault();
  const errorBox = document.getElementById('settings-error');
  errorBox.textContent = '';
  if (form_state.operations.length === 0) {
    errorBox.textContent = I18N.t('bo.choose_op');
    return;
  }
  const nameInput = event.target.querySelector('.name');
  const button = event.target.querySelector('.bo-create');
  button.disabled = true;

  fetch('/api/game', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ game_id: nameInput.value, ...form_state })
  })
    .then(async response => {
      const data = await response.json();
      if (response.status === 409) throw new Error(I18N.t('bo.dup_room'));
      if (response.status === 422) throw new Error(I18N.t('bo.bad_values', { d: data.detail }));
      if (!response.ok) throw new Error(`Error ${response.status}`);
      return data;
    })
    .then(data => {
      nameInput.value = '';
      // Next step for the teacher: share the room. Go to "Sales" and show the QR code.
      showTab('rooms');
      const card = renderRoom(data);
      card.classList.add('just-created');
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => card.classList.remove('just-created'), 2500);
      showQr(data.game_id, `${window.location.origin}/game/${encodeURIComponent(data.game_id)}`, true);
    })
    .catch(error => { errorBox.textContent = error.message; })
    .finally(() => { button.disabled = false; });
}

/* ------------------------------------------------------------------ */
/* Rooms                                                               */
/* ------------------------------------------------------------------ */

function fetchRooms() {
  fetch('/api/game')
    .then(response => response.json())
    .then(data => {
      document.getElementById('rooms-grid').innerHTML = '';
      document.games = {};
      data.games.forEach(renderRoom);
      updateRoomCount();
      // First visit (no hash, no stored tab): open "Sales" when rooms exist.
      if (!document.roomsLoaded && !tabFromHash() && !storedTab() && data.games.length > 0) {
        showTab('rooms');
      }
      document.roomsLoaded = true;
    })
    .catch(error => console.error('Error fetching rooms:', error));
}

function updateRoomCount() {
  const games = Object.values(document.games);
  document.getElementById('tab-rooms-count').textContent = games.length;
  document.getElementById('tab-rooms-live').hidden = !games.some(g => g.status === 'playing');
  document.getElementById('rooms-empty').hidden = games.length > 0;
  document.querySelector('.rooms-head').hidden = games.length === 0;
}

/** Create or update the card of a room. */
function renderRoom(game) {
  document.games[game.game_id] = game;
  const grid = document.getElementById('rooms-grid');
  let card = document.getElementById(`room-${game.game_id}`);
  if (!card) {
    card = document.createElement('article');
    card.id = `room-${game.game_id}`;
    card.className = 'room-card';
    grid.prepend(card);
  }
  const statusInfo = STATUS[game.status];
  const status = statusInfo ? { text: I18N.t(statusInfo.key), icon: statusInfo.icon } : { text: game.status, icon: 'fa-circle' };
  const length = Math.floor(game.track_length);
  const link = `${window.location.origin}/game/${encodeURIComponent(game.game_id)}`;
  const settings = game.settings || { operations: [], level: 0 };
  const catalog = document.challengeCatalog;
  const signs = (catalog ? catalog.operations : [])
    .filter(o => settings.operations.includes(o.op))
    .map(o => `<span class="op-dot op-${opClass(o.op)}" title="${esc(o.name)}">${o.sign}</span>`).join('');
  const profile = catalog && settings.profile ? catalog.profiles.find(p => p.id === settings.profile) : null;

  const players = Object.values(game.players || {}).sort((a, b) => b.position - a.position);
  const playersHtml = players.length === 0
    ? `<p class="no-players"><i class="fa-solid fa-user-clock"></i> ${esc(I18N.t('bo.no_players'))}</p>`
    : players.map((p, i) => `
      <li class="player-row">
        <span class="player-rank">${i + 1}</span>
        <img class="player-avatar" src="${esc(p.image_path || 'images/bs_leon_run.gif')}?first_frame=true" alt="">
        <span class="player-name">${esc(p.name)}</span>
        <span class="player-bar"><span style="width:${Math.min(100, (p.position / length) * 100)}%"></span></span>
        <span class="player-pos">${p.position}/${length}</span>
      </li>`).join('');

  card.dataset.status = game.status;
  card.innerHTML = `
    <header class="room-head">
      <h3 class="room-name">${esc(game.game_id)}</h3>
      <span class="status-pill status-${esc(game.status)}"><i class="fa-solid ${status.icon}"></i> ${esc(status.text)}</span>
    </header>
    <div class="room-settings-chips">
      ${profile ? `<span class="room-chip">${PROFILE_ICONS[profile.id] || '⭐'} ${esc(profile.name)}</span>` : `<span class="room-chip"><i class="fa-solid fa-sliders"></i> ${esc(I18N.t('bo.custom'))}</span>`}
      <span class="room-chip">${signs}</span>
      <span class="room-chip">${stars(settings.level)}</span>
      <span class="room-chip">${length} <i class="fa-solid fa-flag-checkered"></i></span>
    </div>
    <ul class="players">${playersHtml}</ul>
    <div class="room-link">
      <a href="/game/${encodeURIComponent(game.game_id)}" target="_blank" rel="noopener">${esc(link)}</a>
      <button class="icon-btn" data-act="copy" title="${esc(I18N.t('bo.copy_link'))}"><i class="fa-regular fa-copy"></i></button>
      <button class="icon-btn" data-act="qr" title="${esc(I18N.t('bo.show_qr'))}"><i class="fa-solid fa-qrcode"></i></button>
    </div>
    <footer class="room-actions">
      ${game.status === 'waiting'
        ? `<button class="bo-btn bo-btn-green" data-act="start" ${players.length === 0 ? `disabled title="${esc(I18N.t('bo.need_player'))}"` : ''}><i class="fa-solid fa-play"></i> ${esc(I18N.t('bo.start'))}</button>`
        : ''}
      <button class="bo-btn bo-btn-red icon-only" data-act="delete" title="${esc(I18N.t('bo.delete_room'))}"><i class="fa-solid fa-trash"></i></button>
    </footer>`;

  card.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
    const act = b.dataset.act;
    if (act === 'copy') copyLink(link, b);
    if (act === 'qr') showQr(game.game_id, link);
    if (act === 'start') handleStartGame(game.game_id, b);
    if (act === 'delete') {
      confirmAction(I18N.t('bo.confirm_delete', { id: game.game_id }), I18N.t('bo.yes_delete')).then(ok => ok && handleDeleteRoom(game.game_id));
    }
  }));
  updateRoomCount();
  return card;
}

function copyLink(link, button) {
  const done = () => {
    button.innerHTML = '<i class="fa-solid fa-check"></i>';
    setTimeout(() => { button.innerHTML = '<i class="fa-regular fa-copy"></i>'; }, 1500);
  };
  if (navigator.clipboard) {
    navigator.clipboard.writeText(link).then(done).catch(() => window.prompt(I18N.t('bo.copy_prompt'), link));
  } else {
    window.prompt(I18N.t('bo.copy_prompt'), link);
  }
}

function showQr(gameId, link, created = false) {
  document.getElementById('qr-hint').hidden = !created;
  const box = document.getElementById('qr-code');
  box.innerHTML = '';
  document.getElementById('qr-title').textContent = I18N.t('bo.room_n', { id: gameId });
  document.getElementById('qr-link').textContent = link;
  if (window.QRCode) {
    new QRCode(box, { text: link, width: 320, height: 320, correctLevel: QRCode.CorrectLevel.M });
  } else {
    box.textContent = link;
  }
  document.getElementById('qr-overlay').hidden = false;
}

function closeQr() {
  document.getElementById('qr-overlay').hidden = true;
}

function handleStartGame(gameId, button) {
  button.disabled = true;
  fetch(`/api/game/${encodeURIComponent(gameId)}`, { method: 'POST' })
    .then(response => response.json())
    .then(data => {
      if (data.status !== 'playing') throw new Error('not started');
      renderRoom(data);
    })
    .catch(error => {
      console.error('Error starting game:', error);
      button.disabled = false;
    });
}

function handleDeleteRoom(gameId) {
  fetch(`/api/game/${encodeURIComponent(gameId)}`, { method: 'DELETE' })
    .then(() => {
      const card = document.getElementById(`room-${gameId}`);
      if (card) card.remove();
      delete document.games[gameId];
      updateRoomCount();
    })
    .catch(error => console.error('Error deleting room:', error));
}

function handleCleanup() {
  confirmAction(I18N.t('bo.confirm_cleanup'), I18N.t('bo.yes_cleanup')).then(ok => {
    if (!ok) return;
    fetch('/api/game', { method: 'PATCH' })
      .then(() => fetchRooms())
      .catch(error => console.error('Error cleaning up rooms:', error));
  });
}

function handleCloseAll() {
  confirmAction(I18N.t('bo.confirm_close_all'), I18N.t('bo.yes_close_all')).then(ok => {
    if (!ok) return;
    fetch('/api/game', { method: 'DELETE' })
      .then(() => fetchRooms())
      .catch(error => console.error('Error closing rooms:', error));
  });
}
