const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  transports: ['websocket', 'polling']
});

const DB_FILE = process.env.DB_PATH || path.join(__dirname, 'players.json');
let playersDb = [];

function loadDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf8');
      playersDb = JSON.parse(data || '[]');
    } else {
      playersDb = [];
      saveDb();
    }
  } catch (e) {
    console.error('[DB] Error loading:', e);
    playersDb = [];
  }
}

function saveDb() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(playersDb, null, 2));
  } catch (e) {
    console.error('[DB] Error saving:', e);
  }
}

function findPlayerById(id) {
  if (!id) return null;
  const strId = String(id);
  return playersDb.find(p => String(p.tgId) === strId || String(p.id) === strId);
}

function findPlayerByNick(nickname) {
  if (!nickname) return null;
  return playersDb.find(p => p.nickname === nickname);
}

function createPlayer(nickname, tgId = null) {
  const strTgId = tgId ? String(tgId) : null;
  const player = {
    id: strTgId || (Date.now() + Math.random()).toString(),
    tgId: strTgId,
    nickname,
    x: 400, y: 300, dir: 0, action: 'idle',
    money: 10, energy: 100,
    shirt_color: '#4CAF50', shirt_style: 'classic',
    shorts_color: '#ffffff', shorts_style: 'classic',
    hat_color: '#ffffff', hat_style: 'classic',
    shoes_color: '#ffffff', shoes_style: 'classic',
    gloves_color: 'none', gloves_style: 'classic',
    hair_style: 'none', glasses_style: 'classic',
    broom_state: 'none',
    purchased_ids: [],
    last_seen: new Date().toISOString()
  };
  playersDb.push(player);
  saveDb();
  return player;
}

function updatePlayerInDb(id, data) {
  const strId = String(id);
  const idx = playersDb.findIndex(p => String(p.id) === strId || (p.tgId && String(p.tgId) === strId));
  if (idx === -1) return;
  playersDb[idx] = { ...playersDb[idx], ...data, last_seen: new Date().toISOString() };
  saveDb();
}

loadDb();

// Глобальное состояние сервера для ботов (guests) и времени суток
let serverGameTime = 0;
let serverPhaseIndex = 0;
const SERVER_PHASES = ['morning', 'day', 'evening'];
const SERVER_PHASE_DURATION = 600000;
let serverGuests = [];
let serverGuestIdCounter = 1;


function formatPublicPlayer(p) {
  return {
    id: p.id, nickname: p.nickname, x: p.x, y: p.y, dir: p.dir, action: p.action,
    room: p.room || 'lobby',
    shirt_color: p.shirt_color, shirt_style: p.shirt_style || 'classic',
    shorts_color: p.shorts_color, shorts_style: p.shorts_style || 'classic',
    hat_color: p.hat_color, hat_style: p.hat_style || 'classic',
    shoes_color: p.shoes_color, shoes_style: p.shoes_style || 'classic',
    gloves_color: p.gloves_color, gloves_style: p.gloves_style || 'classic',
    hair_style: p.hair_style, glasses_style: p.glasses_style,
    broom_state: p.broom_state || 'none',
    money: p.money, energy: p.energy
  };
}

io.on('connection', (socket) => {
  console.log('[CONNECT]', socket.id);
  let myPlayerId = null;

  socket.on('join', (data, cb) => {
    const { nickname, id, room } = data || {};
    let row = null;

    if (id) {
      row = findPlayerById(id);
    }

    if (!row && nickname) {
      row = findPlayerByNick(nickname.trim());
    }

    if (!row) {
      if (!nickname) return cb && cb({ ok: false, error: 'Нужен ник' });
      row = createPlayer(nickname.trim(), id);
    } else {
      const updates = {};
      if (id && !row.tgId) {
        row.tgId = String(id);
        updates.tgId = row.tgId;
      }
      if (nickname && row.nickname !== nickname.trim()) {
        row.nickname = nickname.trim();
        updates.nickname = row.nickname;
      }
      if (Object.keys(updates).length > 0) {
        updatePlayerInDb(row.id, updates);
      }
    }

    myPlayerId = row.id;
    players[socket.id] = { ...row, room: room || data.room || 'lobby' };

    cb && cb({ 
      ok: true, 
      playerId: row.id, 
      player: players[socket.id],
      guests: serverGuests,
      gameTime: serverGameTime,
      phaseIndex: serverPhaseIndex
    });

    socket.broadcast.emit('playerJoined', formatPublicPlayer(players[socket.id]));

    Object.values(players).forEach(p => {
      if (p.id !== row.id) {
        socket.emit('playerJoined', formatPublicPlayer(p));
      }
    });
  });

  socket.on('move', (data) => {
    if (!myPlayerId || !players[socket.id]) return;
    const p = players[socket.id];
    p.x = data.x; p.y = data.y; p.dir = data.dir || 0; p.action = data.action || 'idle';
    if (data.shirt_color !== undefined) p.shirt_color = data.shirt_color;
    if (data.shirt_style !== undefined) p.shirt_style = data.shirt_style;
    if (data.shorts_color !== undefined) p.shorts_color = data.shorts_color;
    if (data.shorts_style !== undefined) p.shorts_style = data.shorts_style;
    if (data.hat_color !== undefined) p.hat_color = data.hat_color;
    if (data.hat_style !== undefined) p.hat_style = data.hat_style;
    if (data.shoes_color !== undefined) p.shoes_color = data.shoes_color;
    if (data.shoes_style !== undefined) p.shoes_style = data.shoes_style;
    if (data.gloves_color !== undefined) p.gloves_color = data.gloves_color;
    if (data.gloves_style !== undefined) p.gloves_style = data.gloves_style;
    if (data.hair_style !== undefined) p.hair_style = data.hair_style;
    if (data.glasses_style !== undefined) p.glasses_style = data.glasses_style;
    if (data.broom_state !== undefined) p.broom_state = data.broom_state;
    if (data.money !== undefined) p.money = data.money;
    if (data.energy !== undefined) p.energy = data.energy;

    const movePayload = {
      id: myPlayerId, x: p.x, y: p.y, dir: p.dir, action: p.action, room: p.room,
      shirt_color: p.shirt_color, shirt_style: p.shirt_style,
      shorts_color: p.shorts_color, shorts_style: p.shorts_style,
      hat_color: p.hat_color, hat_style: p.hat_style,
      shoes_color: p.shoes_color, shoes_style: p.shoes_style,
      gloves_color: p.gloves_color, gloves_style: p.gloves_style,
      hair_style: p.hair_style, glasses_style: p.glasses_style,
      broom_state: p.broom_state, money: p.money, energy: p.energy
    };

    if (data.room && data.room !== p.room) {
      p.room = data.room;
      socket.broadcast.emit('playerRoomChanged', movePayload);
    } else {
      socket.broadcast.emit('playerMoved', movePayload);
    }
  });

  socket.on('roomChange', (data) => {
    if (!myPlayerId || !players[socket.id]) return;
    const p = players[socket.id];
    if (data && data.room) {
      p.room = data.room;
      if (data.x !== undefined) p.x = data.x;
      if (data.y !== undefined) p.y = data.y;
      if (data.dir !== undefined) p.dir = data.dir;
      if (data.action !== undefined) p.action = data.action;
      socket.broadcast.emit('playerRoomChanged', {
        id: myPlayerId, room: p.room, x: p.x, y: p.y, dir: p.dir, action: p.action,
        shirt_color: p.shirt_color, shirt_style: p.shirt_style,
        shorts_color: p.shorts_color, shorts_style: p.shorts_style,
        hat_color: p.hat_color, hat_style: p.hat_style,
        shoes_color: p.shoes_color, shoes_style: p.shoes_style,
        gloves_color: p.gloves_color, gloves_style: p.gloves_style,
        hair_style: p.hair_style, glasses_style: p.glasses_style,
        broom_state: p.broom_state
      });
    }
  });

  socket.on('profileUpdated', (data) => {
    if (!myPlayerId || !players[socket.id]) return;
    const p = players[socket.id];
    const fields = [
      'x', 'y', 'dir', 'action', 'money', 'energy',
      'shirt_color', 'shirt_style', 'shorts_color', 'shorts_style',
      'hat_color', 'hat_style', 'shoes_color', 'shoes_style',
      'gloves_color', 'gloves_style', 'hair_style', 'glasses_style',
      'broom_state', 'purchased_ids'
    ];
    const upd = {};
    fields.forEach(f => {
      if (data[f] !== undefined) {
        p[f] = data[f];
        upd[f] = data[f];
      }
    });
    updatePlayerInDb(myPlayerId, upd);
    socket.broadcast.emit('playerProfileUpdated', formatPublicPlayer(p));
  });

  socket.on('save', (data) => {
    if (!myPlayerId || !players[socket.id]) return;
    const p = players[socket.id];
    const upd = {};
    const fields = [
      'x', 'y', 'dir', 'action', 'money', 'energy',
      'shirt_color', 'shirt_style', 'shorts_color', 'shorts_style',
      'hat_color', 'hat_style', 'shoes_color', 'shoes_style',
      'gloves_color', 'gloves_style', 'hair_style', 'glasses_style',
      'broom_state', 'purchased_ids'
    ];
    fields.forEach(f => {
      if (data[f] !== undefined) {
        p[f] = data[f];
        upd[f] = data[f];
      }
    });
    updatePlayerInDb(myPlayerId, upd);
  });

  socket.on('guestAction', (data) => {
    if (!myPlayerId || !players[socket.id]) return;
    const { guestId, action, busyBy, x, y, room, dir, targetSeatId, steamSpotIdx } = data || {};
    const g = serverGuests.find(x => x.id === guestId);
    if (!g) return;
    
    if (busyBy !== undefined) g.busyBy = busyBy;
    if (action !== undefined) g.action = action;
    if (x !== undefined) g.x = x;
    if (y !== undefined) g.y = y;
    if (room !== undefined) g.room = room;
    if (dir !== undefined) g.dir = dir;
    if (targetSeatId !== undefined) g.assignedSeatId = targetSeatId;
    if (steamSpotIdx !== undefined) g.steamSpotIdx = steamSpotIdx;

    socket.broadcast.emit('guestUpdated', g);
  });

  socket.on('guestLock', (data) => {
    if (!myPlayerId || !players[socket.id]) return;
    const { guestId, busyBy } = data || {};
    const g = serverGuests.find(x => x.id === guestId);
    if (!g) return;
    g.busyBy = busyBy || myPlayerId;
    io.emit('guestLocked', { guestId: g.id, busyBy: g.busyBy });
  });

  socket.on('guestUnlock', (data) => {
    if (!myPlayerId || !players[socket.id]) return;
    const { guestId } = data || {};
    const g = serverGuests.find(x => x.id === guestId);
    if (!g) return;
    g.busyBy = null;
    io.emit('guestUnlocked', { guestId: g.id });
  });

  socket.on('disconnect', () => {
    if (myPlayerId && players[socket.id]) {
      const p = players[socket.id];
      serverGuests.forEach(g => {
        if (g.busyBy === myPlayerId) {
          g.busyBy = null;
          io.emit('guestUnlocked', { guestId: g.id });
        }
      });
      updatePlayerInDb(myPlayerId, {
        x: p.x, y: p.y, dir: p.dir, action: p.action,
        money: p.money, energy: p.energy,
        shirt_color: p.shirt_color, shirt_style: p.shirt_style,
        shorts_color: p.shorts_color, shorts_style: p.shorts_style,
        hat_color: p.hat_color, hat_style: p.hat_style,
        shoes_color: p.shoes_color, shoes_style: p.shoes_style,
        gloves_color: p.gloves_color, gloves_style: p.gloves_style,
        hair_style: p.hair_style, glasses_style: p.glasses_style,
        broom_state: p.broom_state,
        purchased_ids: p.purchased_ids
      });
      io.emit('playerLeft', { id: myPlayerId });
    }
    delete players[socket.id];
  });
});

app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_req, res) => res.status(200).send('OK'));

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`[SERVER] Listening on http://0.0.0.0:${PORT}`));
