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
    shirt_color: '#4CAF50', shorts_color: '#ffffff',
    hat_color: '#ffffff', shoes_color: '#ffffff',
    gloves_color: 'none', hair_style: 'none', glasses_style: 'none',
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

const players = {};

function formatPublicPlayer(p) {
  return {
    id: p.id, nickname: p.nickname, x: p.x, y: p.y, dir: p.dir, action: p.action,
    room: p.room || 'lobby',
    shirt_color: p.shirt_color, shorts_color: p.shorts_color,
    hat_color: p.hat_color, shoes_color: p.shoes_color,
    gloves_color: p.gloves_color, hair_style: p.hair_style,
    glasses_style: p.glasses_style, money: p.money, energy: p.energy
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

    cb && cb({ ok: true, playerId: row.id, player: players[socket.id] });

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
    if (data.room && data.room !== p.room) {
      p.room = data.room;
      socket.broadcast.emit('playerRoomChanged', { id: myPlayerId, room: p.room, x: p.x, y: p.y, dir: p.dir, action: p.action });
    } else {
      socket.broadcast.emit('playerMoved', { id: myPlayerId, x: p.x, y: p.y, dir: p.dir, action: p.action, room: p.room });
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
      socket.broadcast.emit('playerRoomChanged', { id: myPlayerId, room: p.room, x: p.x, y: p.y, dir: p.dir, action: p.action });
    }
  });

  socket.on('save', (data) => {
    if (!myPlayerId || !players[socket.id]) return;
    const p = players[socket.id];
    const upd = {};
    const fields = [
      'x', 'y', 'dir', 'action', 'money', 'energy',
      'shirt_color', 'shorts_color', 'hat_color', 'shoes_color',
      'gloves_color', 'hair_style', 'glasses_style'
    ];
    fields.forEach(f => {
      if (data[f] !== undefined) {
        p[f] = data[f];
        upd[f] = data[f];
      }
    });
    updatePlayerInDb(myPlayerId, upd);
  });

  socket.on('disconnect', () => {
    if (myPlayerId && players[socket.id]) {
      const p = players[socket.id];
      updatePlayerInDb(myPlayerId, {
        x: p.x, y: p.y, dir: p.dir, action: p.action,
        money: p.money, energy: p.energy,
        shirt_color: p.shirt_color, shorts_color: p.shorts_color,
        hat_color: p.hat_color, shoes_color: p.shoes_color,
        gloves_color: p.gloves_color, hair_style: p.hair_style,
        glasses_style: p.glasses_style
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
