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

// ---------- JSON-хранилище игроков ----------
const DB_FILE = path.join(__dirname, 'players.json');

let playersDb = [];

function loadDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      playersDb = JSON.parse(raw);
    } else {
      playersDb = [];
      saveDb();
    }
  } catch (e) {
    console.error('[DB] Ошибка чтения', e.message);
    playersDb = [];
  }
}

function saveDb() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(playersDb, null, 2));
  } catch (e) {
    console.error('[DB] Ошибка записи', e.message);
  }
}

function findPlayerByNick(nickname) {
  return playersDb.find(p => p.nickname === nickname);
}

function createPlayer(nickname) {
  const player = {
    id: Date.now() + Math.random(),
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
  const idx = playersDb.findIndex(p => p.id === id);
  if (idx === -1) return;
  playersDb[idx] = { ...playersDb[idx], ...data, last_seen: new Date().toISOString() };
  saveDb();
}

loadDb();

// ---------- Хранение состояния в памяти (одно лобби) ----------
const players = {}; // socket.id -> player object

function broadcastPlayerState(socket, targetId) {
  const p = players[targetId];
  if (!p) return;
  socket.emit('playerJoined', {
    id: p.id,
    nickname: p.nickname,
    x: p.x, y: p.y,
    dir: p.dir, action: p.action,
    shirt_color: p.shirt_color, shorts_color: p.shorts_color,
    hat_color: p.hat_color, shoes_color: p.shoes_color,
    gloves_color: p.gloves_color, hair_style: p.hair_style,
    glasses_style: p.glasses_style,
    money: p.money, energy: p.energy
  });
}

// ---------- Socket.io ----------
io.on('connection', (socket) => {
  console.log('[CONNECT]', socket.id);

  let myPlayerId = null;

  socket.on('join', (data, cb) => {
    const { nickname } = data || {};
    if (!nickname || typeof nickname !== 'string') {
      return cb && cb({ ok: false, error: 'Нужен ник' });
    }

    let row = findPlayerByNick(nickname.trim());
    if (!row) {
      row = createPlayer(nickname.trim());
    }

    myPlayerId = row.id;

    players[socket.id] = {
      id: row.id,
      nickname: row.nickname,
      x: row.x, y: row.y, dir: row.dir, action: row.action,
      money: row.money, energy: row.energy,
      shirt_color: row.shirt_color, shorts_color: row.shorts_color,
      hat_color: row.hat_color, shoes_color: row.shoes_color,
      gloves_color: row.gloves_color, hair_style: row.hair_style,
      glasses_style: row.glasses_style
    };

    cb && cb({ ok: true, playerId: row.id, player: players[socket.id] });

    socket.broadcast.emit('playerJoined', {
      id: row.id, nickname: row.nickname,
      x: row.x, y: row.y,
      dir: row.dir, action: row.action,
      shirt_color: row.shirt_color, shorts_color: row.shorts_color,
      hat_color: row.hat_color, shoes_color: row.shoes_color,
      gloves_color: row.gloves_color, hair_style: row.hair_style,
      glasses_style: row.glasses_style,
      money: row.money, energy: row.energy
    });

    Object.values(players).forEach(p => {
      if (p.id !== row.id) {
        broadcastPlayerState(socket, p.id);
      }
    });
  });

  socket.on('move', (data) => {
    if (!myPlayerId || !players[socket.id]) return;
    const p = players[socket.id];
    p.x = data.x;
    p.y = data.y;
    p.dir = data.dir || 0;
    p.action = data.action || 'idle';

    socket.broadcast.emit('playerMoved', {
      id: myPlayerId,
      x: p.x, y: p.y, dir: p.dir, action: p.action
    });
  });

  socket.on('action', (data) => {
    if (!myPlayerId || !players[socket.id]) return;
    const p = players[socket.id];
    if (data.action) p.action = data.action;

    socket.broadcast.emit('playerAction', {
      id: myPlayerId,
      action: data.action || p.action,
      x: p.x, y: p.y,
      ...data
    });
  });

  socket.on('save', (data) => {
    if (!myPlayerId || !players[socket.id]) return;
    const p = players[socket.id];
    const upd = {};
    if (data.x !== undefined) { p.x = data.x; upd.x = data.x; }
    if (data.y !== undefined) { p.y = data.y; upd.y = data.y; }
    if (data.dir !== undefined) { p.dir = data.dir; upd.dir = data.dir; }
    if (data.action !== undefined) { p.action = data.action; upd.action = data.action; }
    if (data.money !== undefined) { p.money = data.money; upd.money = data.money; }
    if (data.energy !== undefined) { p.energy = data.energy; upd.energy = data.energy; }
    if (data.shirt_color !== undefined) { p.shirt_color = data.shirt_color; upd.shirt_color = data.shirt_color; }
    if (data.shorts_color !== undefined) { p.shorts_color = data.shorts_color; upd.shorts_color = data.shorts_color; }
    if (data.hat_color !== undefined) { p.hat_color = data.hat_color; upd.hat_color = data.hat_color; }
    if (data.shoes_color !== undefined) { p.shoes_color = data.shoes_color; upd.shoes_color = data.shoes_color; }
    if (data.gloves_color !== undefined) { p.gloves_color = data.gloves_color; upd.gloves_color = data.gloves_color; }
    if (data.hair_style !== undefined) { p.hair_style = data.hair_style; upd.hair_style = data.hair_style; }
    if (data.glasses_style !== undefined) { p.glasses_style = data.glasses_style; upd.glasses_style = data.glasses_style; }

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
      console.log('[DISCONNECT]', myPlayerId);
    }
    delete players[socket.id];
  });
});

// ---------- Запуск ----------
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`[SERVER] Listening on http://0.0.0.0:${PORT}`);
});
