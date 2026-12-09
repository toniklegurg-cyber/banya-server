const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  transports: ['websocket', 'polling']
});

const players = {}; // Active connected players state in memory

let pgPool = null;
if (process.env.DATABASE_URL) {
  console.log('[DB] DATABASE_URL specified. Initializing PostgreSQL pool...');
  pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  
  // Init table asynchronously
  pgPool.query(`
    CREATE TABLE IF NOT EXISTS players (
      id TEXT PRIMARY KEY,
      tg_id TEXT,
      nickname TEXT,
      data JSONB,
      last_seen TIMESTAMP
    );
  `).then(() => {
    console.log('[DB] PostgreSQL players table initialized.');
  }).catch(err => {
    console.error('[DB] PostgreSQL init table error:', err);
  });
}

const DB_FILE = process.env.DB_PATH || path.join(__dirname, 'players.json');
let playersDb = [];

function loadDb() {
  if (pgPool) return; // Using PostgreSQL
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf8');
      playersDb = JSON.parse(data || '[]');
    } else {
      playersDb = [];
      saveDb();
    }
  } catch (e) {
    console.error('[DB] Error loading players.json:', e);
    playersDb = [];
  }
}

function saveDb() {
  if (pgPool) return; // Using PostgreSQL
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(playersDb, null, 2));
  } catch (e) {
    console.error('[DB] Error saving players.json:', e);
  }
}

async function findAndMergePlayer(tgId, playerId) {
  const strTg = tgId ? String(tgId) : null;
  const strId = playerId ? String(playerId) : null;

  function parseDbRecord(r) {
    if (!r) return null;
    const base = { id: r.id, tgId: r.tg_id || r.tgId, nickname: r.nickname, last_seen: r.last_seen };
    const dataObj = (typeof r.data === 'string') ? JSON.parse(r.data || '{}') : (r.data || {});
    const moneyVal = Math.max(Number(r.money) || 0, Number(dataObj.money) || 0, Number(dataObj.balance) || 0);
    let pIds = [];
    const rawPurchased = r.purchased_ids || r.purchasedIds || dataObj.purchased_ids || dataObj.purchasedIds;
    if (Array.isArray(rawPurchased)) pIds = rawPurchased;
    else if (typeof rawPurchased === 'string') { try { pIds = JSON.parse(rawPurchased); } catch(e) {} }
    return { ...base, ...dataObj, money: moneyVal, purchased_ids: Array.isArray(pIds) ? pIds : [] };
  }

  let matchedRows = [];
  if (pgPool) {
    try {
      const allRes = await pgPool.query('SELECT * FROM players');
      for (const r of allRes.rows) {
        const parsed = parseDbRecord(r);
        if (!parsed) continue;
        const pTg = parsed.tgId ? String(parsed.tgId) : null;
        const pId = parsed.id ? String(parsed.id) : null;
        let matches = false;
        if (strTg && (pTg === strTg || pId === strTg || pId === 'tg_' + strTg)) matches = true;
        if (strId && (pId === strId || pTg === strId || pId === 'tg_' + strId)) matches = true;
        if (matches) matchedRows.push({ raw: r, parsed });
      }
    } catch (err) { console.error('[DB] pg findAndMergePlayer error:', err); }
  } else {
    for (const p of playersDb) {
      const parsed = parseDbRecord(p);
      if (!parsed) continue;
      const pTg = parsed.tgId ? String(parsed.tgId) : null;
      const pId = parsed.id ? String(parsed.id) : null;
      let matches = false;
      if (strTg && (pTg === strTg || pId === strTg || pId === 'tg_' + strTg)) matches = true;
      if (strId && (pId === strId || pTg === strId || pId === 'tg_' + strId)) matches = true;
      if (matches) matchedRows.push({ raw: p, parsed });
    }
  }

  if (matchedRows.length === 0) return null;

  matchedRows.sort((a, b) => {
    const aIsTg = strTg && (String(a.parsed.tgId) === strTg || String(a.parsed.id) === strTg);
    const bIsTg = strTg && (String(b.parsed.tgId) === strTg || String(b.parsed.id) === strTg);
    if (aIsTg && !bIsTg) return -1;
    if (!aIsTg && bIsTg) return 1;
    return new Date(b.parsed.last_seen || 0) - new Date(a.parsed.last_seen || 0);
  });

  const primary = matchedRows[0].parsed;
  let maxMoney = Number(primary.money) || 10;
  const combinedPurchased = new Set(primary.purchased_ids || []);

  for (let i = 1; i < matchedRows.length; i++) {
    const other = matchedRows[i].parsed;
    maxMoney = Math.max(maxMoney, Number(other.money) || 0);
    if (Array.isArray(other.purchased_ids)) other.purchased_ids.forEach(item => combinedPurchased.add(item));
    if ((!primary.nickname || primary.nickname === 'Игрок') && other.nickname) primary.nickname = other.nickname;
  }

  primary.money = maxMoney;
  primary.purchased_ids = Array.from(combinedPurchased);
  if (strTg && !primary.tgId) primary.tgId = strTg;

  const primaryId = primary.id;
  if (pgPool) {
    try {
      const { id: _i, tgId: _t, nickname: _n, last_seen: _l, ...dataProps } = primary;
      await pgPool.query(
        `INSERT INTO players (id, tg_id, nickname, data, last_seen) VALUES ($1, $2, $3, $4, NOW()) ON CONFLICT (id) DO UPDATE SET tg_id = EXCLUDED.tg_id, nickname = EXCLUDED.nickname, data = EXCLUDED.data, last_seen = NOW()`,
        [primaryId, primary.tgId || null, primary.nickname || 'Игрок', JSON.stringify(dataProps)]
      );
      for (let i = 1; i < matchedRows.length; i++) {
        const dupId = matchedRows[i].raw.id;
        if (dupId && dupId !== primaryId) {
          await pgPool.query('DELETE FROM players WHERE id = $1', [dupId]);
        }
      }
    } catch (err) { console.error('[DB] pg merge save error:', err); }
  } else {
    const idx = playersDb.findIndex(p => String(p.id) === String(primaryId));
    if (idx !== -1) playersDb[idx] = { ...playersDb[idx], ...primary, last_seen: new Date().toISOString() };
    const dupIds = matchedRows.slice(1).map(m => m.raw.id);
    playersDb = playersDb.filter(p => !dupIds.includes(p.id));
    saveDb();
  }
  return primary;
}

async function findPlayerById(id) {
  return findAndMergePlayer(null, id);
}
async function createPlayer(nickname, tgId = null) {
  const strTgId = tgId ? String(tgId) : null;
  const player = {
    id: strTgId || (Date.now() + Math.random()).toString(),
    tgId: strTgId,
    nickname,
    x: 400, y: 300, dir: 0, action: 'idle',
    room: 'lobby',
    money: 10, energy: 100,
    shirt_color: '#4CAF50', shirt_style: 'classic',
    shorts_color: '#ffffff', shorts_style: 'classic',
    hat_color: '#ffffff', hat_style: 'classic',
    shoes_color: 'none', shoes_style: 'classic',
    gloves_color: 'none', gloves_style: 'classic',
    hair_style: 'none', glasses_style: 'none',
    broom_state: 'none',
    purchased_ids: [],
    last_seen: new Date().toISOString()
  };

  if (pgPool) {
    const { id, tgId: tId, nickname: nick, last_seen, ...dataProps } = player;
    try {
      await pgPool.query(
        `INSERT INTO players (id, tg_id, nickname, data, last_seen)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (id) DO UPDATE SET tg_id = EXCLUDED.tg_id, nickname = EXCLUDED.nickname, data = EXCLUDED.data, last_seen = NOW()`,
        [id, tId, nick, JSON.stringify(dataProps)]
      );
    } catch (err) {
      console.error('[DB] pg createPlayer error:', err);
    }
  } else {
    playersDb.push(player);
    saveDb();
  }
  return player;
}

async function updatePlayerInDb(id, data) {
  const strId = String(id);
  if (pgPool) {
    try {
      const existing = await findPlayerById(strId);
      if (!existing) {
        console.error(`[DB] updatePlayerInDb error: player not found for id ${strId}`);
        return;
      }
      
      // Защита от потери доната/прогресса / перезаписи меньшими значениями
      const mergedMoney = (data.money !== undefined && existing.money !== undefined) ? Math.max(Number(existing.money) || 0, Number(data.money) || 0) : (data.money !== undefined ? data.money : existing.money);
      let mergedPurchased = existing.purchased_ids || [];
      if (data.purchased_ids && Array.isArray(data.purchased_ids)) {
        const set = new Set([...mergedPurchased, ...data.purchased_ids]);
        mergedPurchased = Array.from(set);
      }

      const updated = { 
        ...existing, 
        ...data, 
        money: mergedMoney, 
        purchased_ids: mergedPurchased 
      };
      const newTgId = updated.tgId || existing.tgId || null;
      const newNick = updated.nickname || existing.nickname || '';
      const pId = existing.id;
      
      const { id: _ignoreId, tgId: _ignoreTg, nickname: _ignoreNick, last_seen: _ignoreLs, ...dataProps } = updated;
      
      const res = await pgPool.query(
        `UPDATE players SET tg_id = $1, nickname = $2, data = $3, last_seen = NOW() WHERE id = $4`,
        [newTgId, newNick, JSON.stringify(dataProps), pId]
      );
      if (res.rowCount === 0) {
        console.error(`[DB] updatePlayerInDb warning: 0 rows updated for id ${pId}`);
      }
    } catch (err) {
      console.error('[DB] pg updatePlayerInDb error:', err);
    }
  } else {
    const idx = playersDb.findIndex(p => String(p.id) === strId || (p.tgId && String(p.tgId) === strId));
    if (idx === -1) {
      console.error(`[DB] updatePlayerInDb error (JSON): player not found for id ${strId}`);
      return;
    }
    const existing = playersDb[idx];
    const mergedMoney = (data.money !== undefined && existing.money !== undefined) ? Math.max(Number(existing.money) || 0, Number(data.money) || 0) : (data.money !== undefined ? data.money : existing.money);
    let mergedPurchased = existing.purchased_ids || [];
    if (data.purchased_ids && Array.isArray(data.purchased_ids)) {
      const set = new Set([...mergedPurchased, ...data.purchased_ids]);
      mergedPurchased = Array.from(set);
    }

    playersDb[idx] = { 
      ...existing, 
      ...data, 
      money: mergedMoney, 
      purchased_ids: mergedPurchased, 
      last_seen: new Date().toISOString() 
    };
    saveDb();
  }
}

loadDb();

// Глобальное состояние сервера для ботов (guests) и времени суток
let serverGameTime = 0;
let serverPhaseIndex = 0;
const SERVER_PHASES = ['morning', 'day', 'evening'];
const SERVER_PHASE_DURATION = 600000;
let serverGuests = [];
let serverGuestIdCounter = 1;

let catState = {
  x: 350,
  y: 200,
  room: 'lobby',
  action: 'idle',
  dir: 0,
  targetX: 350,
  targetY: 200,
  eatFish: false
};

// Авторитетный спавн и тиковый симулятор ботов и кошки на сервере для полной синхронизации
const GUEST_PEAK = 30;
const BASE_GUEST_NAMES = [
  'Иван #', 'Пётр #', 'Сергей #', 'Артём #', 'Максим #', 'Олег #', 'Денис #', 'Роман #',
  'Анна #', 'Мария #', 'Елена #', 'Ольга #', 'Дарья #', 'Алина #', 'София #', 'Вика #'
];

function generateServerGuestName() {
  const base = BASE_GUEST_NAMES[Math.floor(Math.random() * BASE_GUEST_NAMES.length)];
  const num = 1 + Math.floor(Math.random() * 99);
  return `${base.replace(' #', '')} ${num} #`;
}

function serverSpawnGuest() {
  if (serverGuests.length >= GUEST_PEAK) return;
  const gender = Math.random() < 0.48 ? 'female' : 'male';
  const isFemale = gender === 'female';
  const MALE_SKIN_COLORS = ['#ffe0bd', '#f1c27d', '#e0ac69', '#c68642', '#8d5524'];
  const FEMALE_SKIN_COLORS = ['#ffe6cc', '#f5cba7', '#e5b887', '#d19a66', '#9c6434'];
  const HAIR_COLORS = ['#2b1b0e', '#5a3a1a', '#8b5a2b', '#c49a6c', '#1a1a1a', '#b07d3c', '#d84315'];
  const CLOTH_TOP_COLORS = ['#c62828', '#1565c0', '#2e7d32', '#6a1b9a', '#ef6c00', '#37474f', '#ffffff', '#8d6e63'];
  const CLOTH_BOTTOM_COLORS = ['#1a237e', '#283593', '#37474f', '#212121', '#5d4037', '#455a64'];
  const SWIMSUIT_COLORS = ['#e91e63', '#00acc1', '#ff7043', '#8e24aa', '#00897b', '#fdd835', '#d81b60'];
  const SHOES_COLORS = ['#1a1a1a', '#3e2723', '#4e342e', '#263238', '#ffffff', '#8d6e63'];
  const BATH_HAT_COLORS = ['#ffffff', '#d7ccc8', '#1b5e20', '#1565c0', '#c62828', '#ef6c00', '#6a1b9a', '#fbc02d'];
  const BODY_TYPES = ['thin', 'normal', 'muscular', 'belly'];
  const FEMALE_BODY_TYPES = ['slim', 'curvy', 'fit'];
  const HAIR_STYLES = ['short', 'medium', 'bald', 'long'];
  const FEMALE_HAIR_STYLES = ['long', 'ponytail', 'bun', 'bob'];
  const HAT_STYLES = ['none', 'cap', 'beanie', 'bandana'];

  function randomFrom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  const offsetX = (Math.random() - 0.5) * 45;
  const offsetY = (Math.random() - 0.5) * 35;
  const spawnX = Math.max(80, Math.min(720, 330 + offsetX));
  const spawnY = Math.max(50, Math.min(120, 35 + offsetY));

  const g = {
    id: serverGuestIdCounter++,
    name: generateServerGuestName(),
    gender,
    bodyType: isFemale ? randomFrom(FEMALE_BODY_TYPES) : randomFrom(BODY_TYPES),
    skinColor: isFemale ? randomFrom(FEMALE_SKIN_COLORS) : randomFrom(MALE_SKIN_COLORS),
    hairStyle: isFemale ? randomFrom(FEMALE_HAIR_STYLES) : randomFrom(HAIR_STYLES),
    hairColor: randomFrom(HAIR_COLORS),
    clothTopColor: randomFrom(CLOTH_TOP_COLORS),
    clothBottomColor: randomFrom(CLOTH_BOTTOM_COLORS),
    topColor: randomFrom(CLOTH_TOP_COLORS),
    bottomColor: randomFrom(CLOTH_BOTTOM_COLORS),
    swimsuitColor: randomFrom(SWIMSUIT_COLORS),
    shoesColor: randomFrom(SHOES_COLORS),
    bathHatColor: randomFrom(BATH_HAT_COLORS),
    hatStyle: isFemale ? 'none' : randomFrom(HAT_STYLES),
    x: spawnX,
    y: spawnY,
    dir: Math.PI / 2,
    room: 'guests',
    action: 'entering',
    clothed: true,
    busyBy: null,
    assignedSeatId: null,
    steamSpotIdx: null,
    speed: 90 + Math.random() * 30,
    path: [],
    wpIndex: 0
  };
  serverGuests.push(g);
  io.emit('guestsSync', { guests: serverGuests, cat: catState });
}

// Периодический спавн и обновление ботов и кошки на сервере каждые 1000мс
setInterval(() => {
  serverGameTime += 1000;
  if (serverGuests.length < 12 && Math.random() < 0.6) {
    serverSpawnGuest();
  }
  const dt = 1.0;
  serverGuests.forEach(g => {
    if (!g.speed) g.speed = 100;
    if (!g.path) g.path = [];
    if (g.wpIndex === undefined) g.wpIndex = 0;

    if (g.path.length > 0 && g.wpIndex < g.path.length) {
      const wp = g.path[g.wpIndex];
      const dist = Math.hypot(wp.x - g.x, wp.y - g.y);
      const step = g.speed * dt;
      if (dist <= Math.max(step, 8)) {
        g.x = wp.x;
        g.y = wp.y;
        g.wpIndex++;
        if (g.wpIndex >= g.path.length) {
          g.path = [];
          g.wpIndex = 0;
          if (g.action === 'entering') g.action = 'sitting_eating';
        }
      } else {
        g.dir = Math.atan2(wp.y - g.y, wp.x - g.x);
        g.x += Math.cos(g.dir) * step;
        g.y += Math.sin(g.dir) * step;
      }
    } else {
      if (g.action === 'entering' && g.y < 200) {
        g.y += 12;
      } else if (g.action === 'entering') {
        const scatterX = (Math.random() - 0.5) * 45;
        const scatterY = (Math.random() - 0.5) * 35;
        g.x = Math.max(100, Math.min(700, g.x + scatterX));
        g.y = Math.max(150, Math.min(450, g.y + scatterY));
        g.action = 'sitting_eating';
      }
    }
  });

  // Мягкое расталкивание между ботами в одной комнате ближе 26 px
  for (let i = 0; i < serverGuests.length; i++) {
    for (let j = i + 1; j < serverGuests.length; j++) {
      const g1 = serverGuests[i];
      const g2 = serverGuests[j];
      if (g1.room === g2.room && g1.action !== 'sitting' && g1.action !== 'lying' && g2.action !== 'sitting' && g2.action !== 'lying') {
        const dx = g2.x - g1.x;
        const dy = g2.y - g1.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 26 && dist > 0) {
          const overlap = (26 - dist) * 0.5;
          const nx = dx / dist;
          const ny = dy / dist;
          g1.x = Math.max(80, Math.min(720, g1.x - nx * Math.min(overlap, 2)));
          g1.y = Math.max(80, Math.min(520, g1.y - ny * Math.min(overlap, 2)));
          g2.x = Math.max(80, Math.min(720, g2.x + nx * Math.min(overlap, 2)));
          g2.y = Math.max(80, Math.min(520, g2.y + ny * Math.min(overlap, 2)));
        }
      }
    }
  }

  // Cat AI movement update on server
  if (catState.room === 'lobby') {
    if (catState.action === 'walking') {
      const dx = catState.targetX - catState.x;
      const dy = catState.targetY - catState.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 6) {
        catState.x = catState.targetX;
        catState.y = catState.targetY;
        catState.action = Math.random() < 0.4 ? 'sleeping' : 'idle';
      } else {
        catState.dir = Math.atan2(dy, dx);
        catState.x += Math.cos(catState.dir) * 12;
        catState.y += Math.sin(catState.dir) * 12;
      }
    } else if (catState.action === 'idle') {
      if (Math.random() < 0.4) {
        catState.targetX = 200 + Math.random() * 300;
        catState.targetY = 150 + Math.random() * 160;
        catState.action = 'walking';
      } else if (Math.random() < 0.2) {
        catState.action = 'sleeping';
      }
    } else if (catState.action === 'sleeping') {
      if (Math.random() < 0.25) {
        catState.action = 'idle';
      }
    } else {
      catState.action = 'idle';
    }
  }

  io.emit('guestsSync', { guests: serverGuests, cat: catState });
}, 1000);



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
    is_whipping: p.is_whipping || false,
    lying_mode: p.lying_mode || 'vertical',
    head_side: p.head_side || 'top',
    money: p.money, energy: p.energy
  };
}

io.on('connection', (socket) => {
  console.log('[CONNECT]', socket.id);
  let myPlayerId = null;

  socket.on('checkPlayer', async (data, cb) => {
    const { id, tgId } = data || {};
    if (!id && !tgId) return cb && cb({ ok: false, exists: false });
    const row = await findAndMergePlayer(tgId, id);
    if (row) {
      cb && cb({ ok: true, exists: true, player: row });
    } else {
      cb && cb({ ok: true, exists: false });
    }
  });
  socket.on('join', async (data, cb) => {
    const { nickname, id, room, tgId } = data || {};
    let row = await findAndMergePlayer(tgId, id);

    if (!row) {
      if (!nickname) return cb && cb({ ok: false, error: 'Нужен ник' });
      const newId = tgId ? String(tgId) : (id || ('player_' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36)));
      row = await createPlayer(nickname.trim(), tgId, newId);
    } else {
      const updates = {};
      if (tgId && !row.tgId) {
        row.tgId = String(tgId);
        updates.tgId = row.tgId;
      }
      if (nickname && row.nickname !== nickname.trim()) {
        row.nickname = nickname.trim();
        updates.nickname = row.nickname;
      }
      if (Object.keys(updates).length > 0) {
        await updatePlayerInDb(row.id, updates);
      }
    }

    myPlayerId = row.id;
    players[socket.id] = { ...row, room: room || (data && data.room) || 'lobby' };

    const activePlayersMap = {};
    Object.values(players).forEach(p => {
      activePlayersMap[p.id] = formatPublicPlayer(p);
    });

    cb && cb({ 
      ok: true, 
      playerId: row.id, 
      player: players[socket.id],
      players: activePlayersMap,
      guests: serverGuests,
      cat: catState,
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
    if (data.is_whipping !== undefined) p.is_whipping = data.is_whipping;
    if (data.lying_mode !== undefined) p.lying_mode = data.lying_mode;
    if (data.head_side !== undefined) p.head_side = data.head_side;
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
      broom_state: p.broom_state, is_whipping: p.is_whipping,
      lying_mode: p.lying_mode, head_side: p.head_side,
      money: p.money, energy: p.energy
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
      if (data.broom_state !== undefined) p.broom_state = data.broom_state;
      if (data.is_whipping !== undefined) p.is_whipping = data.is_whipping;
      if (data.lying_mode !== undefined) p.lying_mode = data.lying_mode;
      if (data.head_side !== undefined) p.head_side = data.head_side;
      socket.broadcast.emit('playerRoomChanged', {
        id: myPlayerId, room: p.room, x: p.x, y: p.y, dir: p.dir, action: p.action,
        shirt_color: p.shirt_color, shirt_style: p.shirt_style,
        shorts_color: p.shorts_color, shorts_style: p.shorts_style,
        hat_color: p.hat_color, hat_style: p.hat_style,
        shoes_color: p.shoes_color, shoes_style: p.shoes_style,
        gloves_color: p.gloves_color, gloves_style: p.gloves_style,
        hair_style: p.hair_style, glasses_style: p.glasses_style,
        broom_state: p.broom_state, is_whipping: p.is_whipping,
        lying_mode: p.lying_mode, head_side: p.head_side
      });
    }
  });

  socket.on('guestSpawn', (data) => {
    if (!myPlayerId || !players[socket.id]) return;
    if (!data) return;
    const arr = Array.isArray(data) ? data : [data];
    arr.forEach(g => {
      if (g && g.id && !serverGuests.find(x => x.id === g.id)) {
        serverGuests.push(g);
      }
    });
    socket.broadcast.emit('guestUpdated', data);
  });

  socket.on('profileUpdated', (data) => {
    if (!myPlayerId || !players[socket.id]) return;
    const p = players[socket.id];
    const fields = [
      'x', 'y', 'dir', 'action', 'money', 'energy', 'nickname',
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
      if (p.money !== undefined) {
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
      }
      io.emit('playerLeft', { id: myPlayerId });
    }
    delete players[socket.id];
  });
});

// Telegram Bot API helpers
async function callTelegramBot(method, payload) {
  if (!process.env.BOT_TOKEN) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${process.env.BOT_TOKEN}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    return data;
  } catch (err) {
    console.error(`[TelegramBot] Error calling ${method}:`, err);
    return null;
  }
}

app.post('/api/create-star-invoice', async (req, res) => {
  const { userId, itemId, title, description, priceStars } = req.body || {};
  if (!userId || !itemId) {
    return res.status(400).json({ ok: false, error: 'Missing userId or itemId' });
  }
  const botToken = process.env.BOT_TOKEN;
  if (!botToken) {
    return res.status(500).json({ ok: false, error: 'BOT_TOKEN not configured' });
  }

  const invoicePayload = {
    chat_id: String(userId),
    title: title || 'Пакет игровой валюты',
    description: description || 'Покупка за Звёзды Telegram',
    payload: JSON.stringify({ userId: String(userId), itemId }),
    currency: 'XTR',
    prices: [{ label: title || 'Товар', amount: Number(priceStars) || 10 }]
  };

  const data = await callTelegramBot('createInvoiceLink', invoicePayload);
  if (data && data.ok && data.result) {
    return res.json({ ok: true, invoiceUrl: data.result });
  } else {
    console.error('[TelegramBot] createInvoiceLink failed:', data);
    return res.status(500).json({ ok: false, error: data?.description || 'Failed to create invoice link' });
  }
});

// Polling for Telegram Bot updates
let botOffset = 0;
const processedCharges = new Set();
async function pollTelegramUpdates() {
  const botToken = process.env.BOT_TOKEN;
  if (!botToken) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/getUpdates?offset=${botOffset}&timeout=25`);
    const data = await res.json();
    if (data && data.ok && Array.isArray(data.result)) {
      for (const update of data.result) {
        botOffset = update.update_id + 1;
        
        if (update.pre_checkout_query) {
          const qId = update.pre_checkout_query.id;
          await callTelegramBot('answerPreCheckoutQuery', { pre_checkout_query_id: qId, ok: true });
        }

        if (update.message && update.message.successful_payment) {
          const payment = update.message.successful_payment;
          const chargeId = payment.telegram_payment_charge_id;
          if (chargeId && processedCharges.has(chargeId)) {
            return;
          }
          if (chargeId) {
            processedCharges.add(chargeId);
            if (processedCharges.size > 1000) {
              const firstVal = processedCharges.values().next().value;
              processedCharges.delete(firstVal);
            }
          }

          const payloadStr = payment.invoice_payload;
          let payload = {};
          try { payload = JSON.parse(payloadStr); } catch(e){}
          const { userId, itemId } = payload;
          if (userId && itemId) {
            const playerRow = await findPlayerById(userId);
            if (playerRow) {
              let addedCoins = 0;
              let newMoney = playerRow.money || 0;
              let purchasedIds = playerRow.purchased_ids || [];
              if (!Array.isArray(purchasedIds)) purchasedIds = [];

              if (itemId === 'stars_coins_30') {
                addedCoins = 30;
                newMoney += 30;
              } else if (itemId === 'stars_coins_70') {
                addedCoins = 70;
                newMoney += 70;
              } else if (itemId === 'stars_coins_150') {
                addedCoins = 150;
                newMoney += 150;
              } else {
                if (!purchasedIds.includes(itemId)) {
                  purchasedIds.push(itemId);
                }
              }

              playerRow.money = newMoney;
              playerRow.purchased_ids = purchasedIds;
              await updatePlayerInDb(userId, { money: newMoney, purchased_ids: purchasedIds });

              for (const [sId, pSock] of Object.entries(players)) {
                if (pSock.id === String(userId) || pSock.tgId === String(userId)) {
                  io.to(sId).emit('starPurchaseSuccess', { itemId, addedCoins, newMoney });
                }
              }
            }
          }
        }
      }
    }
  } catch (err) {
    console.error('[TelegramBot] Polling error:', err);
  }
}

if (process.env.BOT_TOKEN) {
  console.log('[TelegramBot] Starting Telegram bot getUpdates polling...');
  setInterval(pollTelegramUpdates, 3000);
}

app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_req, res) => res.status(200).send('OK'));

app.get('/api/admin/players', async (req, res) => {
  const { key } = req.query || {};
  if (key !== 'banya2026') {
    return res.status(403).json({ ok: false, error: 'Access denied' });
  }
  try {
    let list = [];
    if (pgPool) {
      const dbRes = await pgPool.query('SELECT id, tg_id, nickname, data, last_seen FROM players ORDER BY last_seen DESC NULLS LAST');
      list = dbRes.rows.map(r => {
        const dataObj = (typeof r.data === 'string') ? JSON.parse(r.data || '{}') : (r.data || {});
        return {
          id: r.id,
          tg_id: r.tg_id,
          nickname: r.nickname || dataObj.nickname,
          money: Number(r.money || dataObj.money || dataObj.balance || 10),
          purchased_ids: r.purchased_ids || dataObj.purchased_ids || dataObj.purchasedIds || [],
          last_seen: r.last_seen
        };
      });
    } else {
      loadDb();
      list = playersDb.map(p => ({
        id: p.id,
        tg_id: p.tgId,
        nickname: p.nickname,
        money: p.money || 10,
        purchased_ids: p.purchased_ids || [],
        last_seen: p.last_seen
      }));
    }
    return res.json({ ok: true, count: list.length, players: list });
  } catch (err) {
    console.error('[Admin] players list error:', err);
    return res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/admin/set-money', async (req, res) => {
  const { key, tgId, money } = req.query || {};
  if (key !== 'banya2026') {
    return res.status(403).json({ ok: false, error: 'Access denied' });
  }
  if (!tgId || money === undefined) {
    return res.status(400).json({ ok: false, error: 'Missing tgId or money' });
  }

  const newMoneyVal = Number(money);
  if (isNaN(newMoneyVal)) {
    return res.status(400).json({ ok: false, error: 'Invalid money value' });
  }

  try {
    let playerRow = await findAndMergePlayer(tgId, null);
    if (!playerRow) {
      // If player doesn't exist yet in DB, create one with this tgId
      playerRow = await createPlayer('Игрок', tgId);
    }

    playerRow.money = newMoneyVal;
    await updatePlayerInDb(playerRow.id, { money: newMoneyVal });

    // Если игрок сейчас онлайн в игре — сразу отправь его сокету событие starPurchaseSuccess ({ newMoney: Number(query.money) })
    let foundOnline = false;
    for (const [sId, pSock] of Object.entries(players)) {
      if (pSock.id === String(playerRow.id) || pSock.tgId === String(tgId)) {
        pSock.money = newMoneyVal;
        foundOnline = true;
        io.to(sId).emit('starPurchaseSuccess', { newMoney: newMoneyVal });
      }
    }

    return res.json({
      ok: true,
      tgId: String(tgId),
      nickname: playerRow.nickname || 'Игрок',
      newMoney: newMoneyVal
    });
  } catch (err) {
    console.error('[Admin] set-money error:', err);
    return res.status(500).json({ ok: false, error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`[SERVER] Listening on http://0.0.0.0:${PORT}`));
