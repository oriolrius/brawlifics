function get_config() {
  var xhr = new XMLHttpRequest();
  xhr.open('GET', '/api/config', false); // false for synchronous
  xhr.send(null);
  if (xhr.status === 200) {
    const data = xhr.responseText;
    const config = JSON.parse(data);
    console.debug('config:', config);
    return config;
  } else {
    console.error('Error fetching config:', xhr.statusText);
    throw new Error(`HTTP error! status: ${xhr.status}`);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.config = get_config();

  document.ldcv = new ldcover({ root: ".ldcv" });
  const table = document.getElementById('games-table');
  const form = document.getElementById('add-room-form');
  const cleanupButton = document.getElementById('cleanup-button');
  const closeAllButton = document.getElementById('close-all-button');
  // Fetch and display all rooms
  fetchRooms();

  // Add input validation for room name
  const nameInput = form.querySelector('.name');
  nameInput.addEventListener('keypress', (e) => {
    // Only allow alphanumeric characters
    if (!(/[a-zA-Z0-9]/).test(e.key)) {
      e.preventDefault();
    }
  });

  // Also prevent paste of invalid characters
  nameInput.addEventListener('paste', (e) => {
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData('text');
    const validText = text.replace(/[^a-zA-Z0-9]/g, '');
    document.execCommand('insertText', false, validText);
  });


  // Challenge settings: operations, level, race length and age profiles.
  setupChallengeSettings();

  // Add new room
  form.addEventListener('submit', handleFormSubmit);
  cleanupButton.addEventListener('click', handleCleanup);
  closeAllButton.addEventListener('click', handleCloseAll);

  // mqtt connection
  document.client = mqtt.connect(
    Brawlifics.mqttUrl(document.config), {
    clean: true,
    clientId: "bo-" + Math.random().toString(36).substring(2, 10),
    protocolVersion: 4,
    connectTimeout: 10 * 1000,
    reconnectPeriod: 2000
  });
  // set callback handlers
  document.client.on('connect', onConnect);
  document.client.on('disconnect', onConnectionLost);
  document.client.on('message', (topic, message) => onMessageArrived(topic, message));

  // called when the client connects
  function onConnect() {
    console.debug("MQTT connected");
    document.client.subscribe("brawlifics/game/+/status");
    console.debug("Subscribed to brawlifics/game/+/status");
    document.client.subscribe("brawlifics/game/+/players");
    console.debug("Subscribed to brawlifics/game/+/players");
    // client.subscribe("brawlifics/game/+/winner");
  }

  // called when the client loses its connection
  function onConnectionLost(responseObject) {
    if (responseObject.errorCode !== 0) {
      console.error("onConnectionLost:" + responseObject.errorMessage);
    }
  }

  /**
   * @param {string} topic
   * @param {Buffer} message
   */
  function onMessageArrived(topic, message) {
    console.debug(`onMessageArrived: ${topic} - ${message.toString()}`);
    if (topic.match(/^brawlifics\/game\/[^/]+\/players$/)) {
      console.debug('Received players message');
      const gameId = topic.split('/')[2];
      // check if the game is in the table
      const row = document.getElementById(`data-game-id-${gameId}`);
      const parsed_message = JSON.parse(message.toString());
      if (row) {
        const players = Object.values(parsed_message.players);
        row.querySelector('.players-cell').innerHTML = players.map(player => `${player.name} (${player.position})<br />`).join('');
      } else {
        console.debug('adding new game to table');
        addRoomToTable(parsed_message);
      }
    } else if (topic.match(/^brawlifics\/game\/[^/]+\/status$/)) {
      const gameId = topic.split('/')[2];
      const statusCell = document.getElementById(`status-${gameId}`);
      statusCell.innerHTML = message.toString();
    }
  }
});

function handleCleanup() {
  document.ldcv.get()
    .then(function (ret) {
      if (ret == 1) {
        fetch('/api/game', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          }
        })
          .then(response => response.json())
          .then(data => {
            console.debug('Rooms cleaned up:', data);
            if (data.games_removed === 0) {
              return;
            }
            const table = document.getElementById('games-table');
            // remove all rows from the table, not headers
            while (table.rows.length > 1) {
              table.deleteRow(1);
            }
            fetchRooms();
          })
          .catch(error => {
            console.error('Error cleaning up rooms:', error);
          });
      }
    });
}

function handleCloseAll() {
  document.ldcv.get()
    .then(function (ret) {
      if (ret == 1) {
        fetch('/api/game', {
          method: 'DELETE',
        })
          .then(response => response.json())
          .then(data => {
            console.debug('All games closed:', data);
            if (data.games_closed === 0) {
              return;
            }
            const table = document.getElementById('games-table');
            // remove all rows from the table, not headers
            while (table.rows.length > 1) {
              table.deleteRow(1);
            }
            fetchRooms();
          });
      }
    });
}

/**
 * Fetch all rooms from the API and display them in the table.
 */
function fetchRooms() {
  fetch('/api/game', {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json'
    }
  })
    .then(response => response.json())
    .then(data => {
      console.debug('games:', data);
      data.games.forEach(game => {
        console.debug('game:', game);
        addRoomToTable(game);
      });
    })
    .catch(error => {
      console.error('Error fetching rooms:', error);
    });
}

/**
 * Handle the form submission to add a new room.
 * @param {Event} event - The submit event.
 */
function handleFormSubmit(event) {
  event.preventDefault();
  const errorBox = document.getElementById('settings-error');
  errorBox.textContent = '';

  const message = {
    game_id: event.target.querySelector('.name').value,
    ...readChallengeSettings()
  };
  if (message.operations.length === 0) {
    errorBox.textContent = 'Tria com a mínim una operació.';
    return;
  }

  fetch('/api/game', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(message)
  })
    .then(async response => {
      const data = await response.json();
      if (response.status === 409) throw new Error('Ja hi ha una sala amb aquest nom.');
      if (response.status === 422) throw new Error(`Valors no vàlids: ${JSON.stringify(data.detail)}`);
      if (!response.ok) throw new Error(`Error ${response.status}`);
      return data;
    })
    .then(data => {
      if (!document.getElementById(`data-game-id-${data.game_id}`)) addRoomToTable(data);
      event.target.querySelector('.name').value = '';
    })
    .catch(error => {
      console.error('Error creating room:', error);
      errorBox.textContent = error.message;
    });
}

/**
 * Load the catalog (operations, levels, age profiles) and build the form.
 */
function setupChallengeSettings() {
  fetch('/api/challenges')
    .then(response => response.json())
    .then(catalog => {
      document.challengeCatalog = catalog;
      const profile = document.getElementById('profile');
      catalog.profiles.forEach(p => {
        profile.add(new Option(`${p.name} (${p.ages})`, p.id));
      });
      profile.add(new Option('Personalitzat', ''));

      const operations = document.getElementById('operations');
      catalog.operations.forEach(o => {
        const label = document.createElement('label');
        label.className = 'op-choice';
        label.innerHTML = `<input type="checkbox" value="${o.op}"> <b>${o.sign}</b> ${o.name}`;
        operations.appendChild(label);
      });

      const level = document.getElementById('level');
      catalog.levels.forEach(l => level.add(new Option(`${l.level} - ${l.name}`, l.level)));

      const length = document.getElementById('track-length');
      catalog.track_lengths.forEach(n => length.add(new Option(`${n} respostes correctes`, n)));

      profile.addEventListener('change', () => applyProfile(profile.value));
      operations.addEventListener('change', onSettingsEdited);
      level.addEventListener('change', onSettingsEdited);
      length.addEventListener('change', onSettingsEdited);
      document.getElementById('age').addEventListener('input', onAgeChanged);

      profile.value = catalog.default_profile;
      applyProfile(catalog.default_profile);
    })
    .catch(error => console.error('Error loading challenge catalog:', error));
}

/** Put the values of a profile in the form. */
function applyProfile(id) {
  const p = document.challengeCatalog.profiles.find(x => x.id === id);
  if (!p) { updateLevelDetails(); return; }
  document.querySelectorAll('#operations input').forEach(box => {
    box.checked = p.operations.includes(box.value);
  });
  document.getElementById('level').value = p.level;
  document.getElementById('track-length').value = p.track_length;
  updateLevelDetails();
}

/** The teacher changed a value: the room is now "Personalitzat". */
function onSettingsEdited() {
  const s = readChallengeSettings();
  const match = document.challengeCatalog.profiles.find(p =>
    p.level === s.level && p.track_length === s.track_length &&
    p.operations.join() === s.operations.join());
  document.getElementById('profile').value = match ? match.id : '';
  updateLevelDetails();
}

/** Recommend a profile for the age of the youngest player. */
function onAgeChanged(event) {
  const hint = document.getElementById('age-hint');
  const age = parseInt(event.target.value);
  if (!(age >= 3 && age <= 18)) { hint.textContent = ''; return; }
  fetch(`/api/challenges/recommend?age=${age}`)
    .then(response => response.json())
    .then(p => {
      hint.textContent = `Recomanat: ${p.name}`;
      document.getElementById('profile').value = p.id;
      applyProfile(p.id);
    });
}

/** Show what the chosen level means for each chosen operation. */
function updateLevelDetails() {
  const catalog = document.challengeCatalog;
  const s = readChallengeSettings();
  const info = catalog.levels.find(l => l.level === s.level);
  const list = document.getElementById('level-details');
  list.innerHTML = '';
  catalog.operations.filter(o => s.operations.includes(o.op)).forEach(o => {
    const item = document.createElement('li');
    item.textContent = `${o.sign} ${o.name}: ${info[o.op]}`;
    list.appendChild(item);
  });
}

/** Read the settings from the form, in the API format. */
function readChallengeSettings() {
  const profile = document.getElementById('profile').value;
  return {
    profile: profile || null,
    operations: [...document.querySelectorAll('#operations input:checked')].map(b => b.value),
    level: parseInt(document.getElementById('level').value),
    track_length: parseInt(document.getElementById('track-length').value)
  };
}

/**
 * Add a game_id to the table.
 * @param {Object} game - The game_id to add.
 */
function addRoomToTable(game) {
  console.debug('addRoomToTable:', game);
  const table = document.getElementById('games-table').querySelector('tbody');
  const newRow = table.insertRow();
  newRow.id = `data-game-id-${game.game_id}`;

  const nameCell = newRow.insertCell(0);
  const statusCell = newRow.insertCell(1);
  const settingsCell = newRow.insertCell(2);
  const playersCell = newRow.insertCell(3);
  const linkCell = newRow.insertCell(4);
  const actionsCell = newRow.insertCell(5);
  playersCell.className = 'players-cell';
  if (game.settings) {
    settingsCell.textContent = `${game.settings.label} · ${Math.floor(game.track_length)} respostes`;
  }

  nameCell.innerHTML = game.game_id;
  statusCell.innerHTML = game.status;
  statusCell.id = `status-${game.game_id}`;

  // iterate game.players and add them to the cell
  console.debug('game.players:', Object.keys(game.players).length);
  // check if game.players is an object
  if (typeof game.players === 'object' && Object.keys(game.players).length > 0) {
    const sortedPlayers = Object.values(game.players)
      .sort((a, b) => b.position - a.position);

    sortedPlayers.forEach((player, index) => {
      const position = index + 1;
      playersCell.innerHTML += `${position}. ${player.name} (${player.position})<br />`;
    });
  } else {
    playersCell.innerHTML = "None";
  }

  const link = `/game/${game.game_id}`;
  const fullLink = window.location.origin + link;

  linkCell.innerHTML = `<a href="${link}">${fullLink}</a>`;

  // Create delete button
  const deleteButton = document.createElement('button');
  deleteButton.className = 'button delete-button';
  deleteButton.innerHTML = '<i class="fa-solid fa-trash"></i>';
  deleteButton.addEventListener('click', () => {
    document.ldcv.get()
      .then(function (ret) {
        if (ret == 1) {
          handleDeleteRoom(game.game_id, newRow);
        }
      });
  });
  deleteButton.style.display = 'inline-block';

  // Create start button
  const startButton = document.createElement('button');
  startButton.id = 'start-button-' + game.game_id;
  startButton.className = 'button start-button';
  startButton.innerHTML = '<i class="fa-solid fa-play"></i>';
  startButton.addEventListener('click', () => {
    startButton.style.display = 'none';
    handleStartGame(game.game_id, newRow);
  });
  if (game.status === 'playing' || game.status === 'finished') {
    startButton.style.display = 'none';
  } else {
    startButton.style.display = 'inline-block';
  }

  // Append buttons to the actions cell
  actionsCell.appendChild(deleteButton);
  actionsCell.appendChild(startButton);
}

function handleStartGame(game_id, row) {
  fetch("/api/game/" + game_id, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ game_id: game_id })
  })
    .then(response => response.json())
    .then(data => {
      console.debug('Game started:', data);
      if (data.status !== 'playing') {
        console.error('Error starting game:', data);
        return;
      }
      row.cells[1].innerHTML = data.status;
    })
    .catch(error => {
      console.error('Error starting game:', error);
    });
}

/**
 * Handle the deletion of a room.
 * @param {string} game_id - The game ID of the room to delete.
 * @param {HTMLTableRowElement} row - The table row to remove.
 */
function handleDeleteRoom(game_id, row) {
  fetch("/api/game/" + game_id, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ game_id: game_id })
  })
    .then(response => response.json())
    .then(data => {
      console.debug('Room deleted:', data);
      row.remove();
    })
    .catch(error => {
      console.error('Error deleting room:', error);
    });
}
