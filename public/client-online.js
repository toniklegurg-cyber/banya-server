(() => {
  'use strict';
  const SERVER_URL = window.BANYA_SERVER_URL || (location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? 'http://localhost:3000' : '');
  const online = { socket: null, myId: null, connected: false, ready: false, offline: false, players: {} };
  function connectSocket(){
    if(online.socket) return;
    online.socket = io(SERVER_URL, { transports: ['websocket', 'polling'], timeout: 55000, reconnection: true });
    online.socket.on('connect', () => { online.connected = true; online.ready = true; online.offline = false; });
    online.socket.on('disconnect', () => { online.connected = false; online.ready = false; });
    online.socket.on('joined', (data) => {
      if(!data || !data.ok) return;
      online.myId = data.playerId;
      online.ready = true;
      online.offline = false;
      if(data.players && typeof data.players === 'object') {
        for(const [pid, pdata] of Object.entries(data.players)) {
          if(pid !== online.myId) online.players[pid] = pdata;
        }
      }
    });
    online.socket.on('playerJoined', (p) => {
      if(!p || !p.id || p.id === online.myId) return;
      online.players[p.id] = p;
    });
    online.socket.on('playerMoved', (p) => {
      if(!p || !p.id || p.id === online.myId) return;
      if(!online.players[p.id]) online.players[p.id] = {};
      Object.assign(online.players[p.id], p);
    });
    online.socket.on('playerRoomChanged', (p) => {
      if(!p || !p.id || p.id === online.myId) return;
      if(!online.players[p.id]) online.players[p.id] = {};
      Object.assign(online.players[p.id], p);
    });
    online.socket.on('playerProfileUpdated', (p) => {
      if(!p || !p.id || p.id === online.myId) return;
      if(!online.players[p.id]) online.players[p.id] = {};
      Object.assign(online.players[p.id], p);
    });
    online.socket.on('playerLeft', (data) => {
      if(!data || !data.id) return;
      delete online.players[data.id];
    });
    online.socket.on('guestsSync', (data) => {
      if(!window.state) return;
      let incomingGuests = [];
      if(Array.isArray(data)) {
        incomingGuests = data;
      } else if(data && typeof data === 'object') {
        if(Array.isArray(data.guests)) incomingGuests = data.guests;
        if(data.cat && window.state.cat) {
          Object.assign(window.state.cat, data.cat);
          window.state.cat.initialized = true;
        }
      }
      if(!window.state.guests) window.state.guests = [];
      incomingGuests.forEach(ing => {
        let existing = window.state.guests.find(x => x.id === ing.id);
        if(existing) {
          existing.targetX = ing.x;
          existing.targetY = ing.y;
          if(existing.room !== ing.room || Math.hypot(ing.x - existing.x, ing.y - existing.y) > 250) {
            existing.x = ing.x;
            existing.y = ing.y;
            existing.targetX = ing.x;
            existing.targetY = ing.y;
          }
          existing.room = ing.room;
          existing.action = ing.action;
          existing.dir = ing.dir;
          Object.assign(existing, ing);
          existing.targetX = ing.x;
          existing.targetY = ing.y;
        } else {
          ing.targetX = ing.x;
          ing.targetY = ing.y;
          window.state.guests.push(ing);
        }
      });
    });
    online.socket.on('guestUpdated', (updatedG) => {
      if(!window.state || !Array.isArray(window.state.guests)) return;
      const idx = window.state.guests.findIndex(x => x.id === updatedG.id);
      if(idx !== -1) {
        const existing = window.state.guests[idx];
        existing.targetX = updatedG.x;
        existing.targetY = updatedG.y;
        if(existing.room !== updatedG.room || Math.hypot(updatedG.x - existing.x, updatedG.y - existing.y) > 250) {
          existing.x = updatedG.x;
          existing.y = updatedG.y;
          existing.targetX = updatedG.x;
          existing.targetY = updatedG.y;
        }
        Object.assign(existing, updatedG);
        existing.targetX = updatedG.x;
        existing.targetY = updatedG.y;
      } else {
        updatedG.targetX = updatedG.x;
        updatedG.targetY = updatedG.y;
        window.state.guests.push(updatedG);
      }
    });
  }
  function interpolateGuests() {
    if (!window.state || !Array.isArray(window.state.guests)) return;
    for (const g of window.state.guests) {
      if (g.targetX === undefined || g.targetY === undefined) {
        g.targetX = g.x;
        g.targetY = g.y;
      }
      const dist = Math.hypot(g.targetX - g.x, g.targetY - g.y);
      if (dist < 1.5 || dist > 250) {
        g.x = g.targetX;
        g.y = g.targetY;
      } else {
        g.x += (g.targetX - g.x) * 0.25;
        g.y += (g.targetY - g.y) * 0.25;
      }
    }
  }
  function checkPlayer(idOrObj, cb){
    if(!online.socket) connectSocket();
    let tgIdVal = null;
    try {
      if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe && window.Telegram.WebApp.initDataUnsafe.user) {
        tgIdVal = window.Telegram.WebApp.initDataUnsafe.user.id ? String(window.Telegram.WebApp.initDataUnsafe.user.id) : null;
      }
    } catch(e) {}
    let localId = null;
    try {
      localId = localStorage.getItem('banya_player_id');
      if (!localId && !tgIdVal) {
        localId = 'player_' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
        localStorage.setItem('banya_player_id', localId);
      }
    } catch(e) {}

    const targetId = tgIdVal || (typeof idOrObj === 'object' && idOrObj !== null ? (idOrObj.tgId || idOrObj.id) : (typeof idOrObj === 'string' ? idOrObj : null)) || localId;

    online.socket.emit('checkPlayer', { id: targetId, tgId: tgIdVal }, (resp) => {
      if(resp && resp.ok && resp.exists){
        cb && cb(resp.player);
      } else {
        cb && cb(null);
      }
    });
  }

  function loginWithNickname(nickname, userId, onSuccess, onError){
    if(!online.socket) connectSocket();
    let tgIdVal = null;
    try {
      if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe && window.Telegram.WebApp.initDataUnsafe.user) {
        tgIdVal = window.Telegram.WebApp.initDataUnsafe.user.id ? String(window.Telegram.WebApp.initDataUnsafe.user.id) : null;
      }
    } catch(e) {}
    let localId = null;
    try {
      localId = localStorage.getItem('banya_player_id');
      if (!localId && !tgIdVal) {
        localId = 'player_' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
        localStorage.setItem('banya_player_id', localId);
      }
    } catch(e) {}

    const finalUserId = tgIdVal ? String(tgIdVal) : (userId || localId);

    online.socket.emit('join', { nickname, id: finalUserId, tgId: tgIdVal ? String(tgIdVal) : null, room: window.state ? window.state.room : 'lobby' }, (resp) => {
      if(resp && resp.ok){
        online.myId = resp.playerId; online.ready = true; online.offline = false;
        if(resp.player && resp.player.id) {
          try { localStorage.setItem('banya_player_id', resp.player.id); } catch(e){}
        }
        if(resp.players && typeof resp.players === 'object') {
          for(const [pid, pdata] of Object.entries(resp.players)) {
            if(pid !== online.myId) online.players[pid] = pdata;
          }
        }
        if(resp.guests && window.state) window.state.guests = resp.guests;
        if(resp.cat && window.state && window.state.cat) {
          Object.assign(window.state.cat, resp.cat);
          window.state.cat.initialized = true;
        }
        onSuccess && onSuccess(resp.player, resp);
      } else {
        onError && onError(resp && resp.error ? resp.error : 'Ошибка входа');
      }
    });
  }
  function syncPlayer(localPlayer){
    if(online.offline || !online.ready || !online.socket || !localPlayer) return;
    online.socket.emit('move', { x: localPlayer.x || 0, y: localPlayer.y || 0, dir: localPlayer.dir || 0, action: localPlayer.action || 'idle', room: window.state ? window.state.room : 'lobby' });
  }
  function saveProfile(profileData){
    if(online.offline || !online.ready || !online.socket || !profileData) return;
    online.socket.emit('save', profileData);
  }
  function notifyRoomChange(room, localPlayer){
    if(online.offline || !online.ready || !online.socket) return;
    online.socket.emit('roomChange', { room, player: localPlayer });
  }
  function guestAction(data){
    if(online.offline || !online.ready || !online.socket) return;
    online.socket.emit('guestAction', data);
  }
  function guestLock(guestId){
    if(online.offline || !online.ready || !online.socket) return;
    online.socket.emit('guestLock', { guestId, busyBy: online.myId });
  }
  function guestUnlock(guestId){
    if(online.offline || !online.ready || !online.socket) return;
    online.socket.emit('guestUnlock', { guestId });
  }
  function renderRemotePlayers(ctx, worldToScreen, scale) {
    if (!online.players) return;
    const currentRoom = window.state ? window.state.room : 'lobby';
    for (const [id, p] of Object.entries(online.players)) {
      if (!p || p.room !== currentRoom || p.x === undefined || p.y === undefined) continue;

      if (p._renderX === undefined || Math.abs(p._renderX - p.x) > 300) {
        p._renderX = p.x;
        p._renderY = p.y;
      } else {
        p._renderX += (p.x - p._renderX) * 0.25;
        p._renderY += (p.y - p._renderY) * 0.25;
      }

      const s = worldToScreen(p._renderX, p._renderY);
      const r = 18 * scale * 1.3;

      if (window.GameRender) {
        const isWhipping = (window.state && window.state.gameTime < p.whippingUntil) || p.is_whipping;
        if (p.action === 'swimming' || p.action === 'in_font') {
          if (typeof window.GameRender.inWater === 'function') {
            window.GameRender.inWater(ctx, s.x, s.y, r, p.action === 'swimming', p, scale, performance.now() / 200);
          }
        } else if (p.action === 'lying') {
          if (typeof window.GameRender.lying === 'function') {
            window.GameRender.lying(ctx, s.x, s.y, r, p.lying_mode || 'vertical', p.head_side || 'top', isWhipping, p, scale);
          }
        } else if (p.action === 'eating') {
          if (typeof window.GameRender.eating === 'function') {
            window.GameRender.eating(ctx, s.x, s.y, r, p.food_emoji || '🍔', p, scale);
          }
        } else if (p.action === 'sitting') {
          if (typeof window.GameRender.seated === 'function') {
            window.GameRender.seated(ctx, s.x, s.y, r, isWhipping, p, scale);
          }
        } else {
          if (typeof window.GameRender.standing === 'function') {
            window.GameRender.standing(ctx, s.x, s.y, r, isWhipping, p, scale, performance.now() / 200);
          }
        }
      } else {
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.ellipse(s.x, s.y + r * 0.94, r * 0.82, r * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(s.x, s.y);
        const headSize = r * 0.80, torsoW = r * 1.02, torsoH = r * 1.24, skin = '#ffd8b5';
        ctx.fillStyle = p.shirt_color || '#2e7d32';
        ctx.beginPath();
        ctx.ellipse(0, 0, torsoW * 0.5, torsoH * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        const headCY = -torsoH * 0.42 - headSize * 0.5;
        ctx.fillStyle = skin;
        ctx.beginPath();
        ctx.arc(0, headCY, headSize * 0.54, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (p.nickname) {
        ctx.save();
        ctx.font = `bold ${11 * scale}px sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 2.5 * scale;
        ctx.fillStyle = '#fff';
        ctx.strokeText(p.nickname, s.x, s.y - 44 * scale * 1.3);
        ctx.fillText(p.nickname, s.x, s.y - 44 * scale * 1.3);
        ctx.restore();
      }
    }
  }
  window.BanyaOnline = {
    connect: connectSocket,
    login: loginWithNickname,
    checkPlayer: checkPlayer,
    sync: syncPlayer,
    save: saveProfile,
    roomChange: notifyRoomChange,
    renderRemote: renderRemotePlayers,
    renderRemotePlayers: renderRemotePlayers,
    guestAction: guestAction,
    guestLock: guestLock,
    guestUnlock: guestUnlock,
    lockGuest: guestLock,
    unlockGuest: guestUnlock,
    interpolateGuests: interpolateGuests,
    get ready(){ return online.ready; },
    get myId(){ return online.myId; },
    get players(){ return online.players; },
    get offline(){ return online.offline; }
  };
})();