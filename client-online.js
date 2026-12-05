/**
 * client-online.js
 * Сетевой модуль для игры "Русская Баня".
 * Работает онлайн с сервером Render, при недоступности — офлайн.
 */
(() => {
  'use strict';

  const SERVER_URL = 'https://banya-server.onrender.com';

  const online = {
    socket: null,
    myId: null,
    connected: false,
    players: {},
    ready: false,
    lastSend: 0,
    sendInterval: 100,
    offline: false
  };

  function connectSocket() {
    if (online.socket) return;

    online.socket = io(SERVER_URL, { 
      transports: ['websocket', 'polling'],
      timeout: 45000,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 3000
    });

    online.socket.on('connect', () => {
      online.connected = true;
      online.ready = true;
      online.offline = false;
      console.log('[ONLINE] Connected', online.socket.id);
      updateOnlineStatus('Онлайн', '#4CAF50');
    });

    online.socket.on('disconnect', () => {
      online.connected = false;
      online.ready = false;
      console.log('[ONLINE] Disconnected');
      if (!online.offline) updateOnlineStatus('Офлайн', '#e53935');
    });

    online.socket.on('connect_error', (err) => {
      console.error('[ONLINE] Connect error', err.message);
      if (!online.offline) updateOnlineStatus('Сервер засыпает...', '#ffa500');
    });

    online.socket.on('joined', (data) => {
      if (!data || !data.ok) {
        console.error('[ONLINE] Join failed', data);
        return;
      }
      online.myId = data.playerId;
      online.ready = true;
      online.offline = false;
      console.log('[ONLINE] Joined as', online.myId, data.player);
      applyServerPlayerToLocal(data.player);
    });

    online.socket.on('playerJoined', (p) => {
      if (p.id === online.myId) return;
      online.players[p.id] = {
        x: p.x, y: p.y, dir: p.dir || 0, action: p.action || 'idle',
        nickname: p.nickname,
        shirt_color: p.shirt_color || '#4CAF50',
        shorts_color: p.shorts_color || '#ffffff',
        hat_color: p.hat_color || '#ffffff',
        shoes_color: p.shoes_color || '#ffffff',
        gloves_color: p.gloves_color || 'none',
        hair_style: p.hair_style || 'none',
        glasses_style: p.glasses_style || 'none',
        money: p.money || 10,
        energy: p.energy || 100
      };
      console.log('[ONLINE] Player joined', p.nickname);
    });

    online.socket.on('playerMoved', (p) => {
      if (p.id === online.myId) return;
      if (!online.players[p.id]) {
        online.players[p.id] = { nickname: 'Игрок', x: 0, y: 0, dir: 0, action: 'idle' };
      }
      online.players[p.id].x = p.x;
      online.players[p.id].y = p.y;
      online.players[p.id].dir = p.dir || 0;
      online.players[p.id].action = p.action || 'idle';
    });

    online.socket.on('playerAction', (p) => {
      if (p.id === online.myId) return;
      if (!online.players[p.id]) {
        online.players[p.id] = { nickname: 'Игрок', x: 0, y: 0, dir: 0, action: 'idle' };
      }
      online.players[p.id].action = p.action || 'idle';
      online.players[p.id].x = p.x;
      online.players[p.id].y = p.y;
    });

    online.socket.on('playerLeft', (data) => {
      if (online.players[data.id]) {
        delete online.players[data.id];
        console.log('[ONLINE] Player left', data.id);
      }
    });
  }

  function loginWithNickname(nickname, onSuccess, onError) {
    if (!online.socket) connectSocket();
    if (!online.socket) return;

    let timeout = setTimeout(() => {
      // Если сервер не ответил за 45 сек — переходим в офлайн
      online.offline = true;
      online.ready = true;
      updateOnlineStatus('Офлайн (сервер спит)', '#666');
      onSuccess && onSuccess({
        id: Date.now(),
        nickname: nickname,
        x: 400, y: 300, dir: 0, action: 'idle',
        money: 10, energy: 100,
        shirt_color: '#4CAF50', shorts_color: '#ffffff',
        hat_color: '#ffffff', shoes_color: '#ffffff',
        gloves_color: 'none', hair_style: 'none', glasses_style: 'none'
      });
    }, 45000);

    online.socket.emit('join', { nickname }, (resp) => {
      clearTimeout(timeout);
      if (resp && resp.ok) {
        online.myId = resp.playerId;
        online.ready = true;
        online.offline = false;
        applyServerPlayerToLocal(resp.player);
        onSuccess && onSuccess(resp.player);
      } else {
        onError && onError(resp && resp.error ? resp.error : 'Ошибка входа');
      }
    });
  }

  function syncPlayer(localPlayer) {
    if (online.offline || !online.ready || !online.socket || !localPlayer) return;
    const now = Date.now();
    if (now - online.lastSend < online.sendInterval) return;
    online.lastSend = now;
    online.socket.emit('move', {
      x: localPlayer.x !== undefined ? localPlayer.x : 0,
      y: localPlayer.y !== undefined ? localPlayer.y : 0,
      dir: localPlayer.dir !== undefined ? localPlayer.dir : 0,
      action: localPlayer.action || 'idle'
    });
  }

  function saveProfile(profile) {
    if (online.offline || !online.ready || !online.socket) return;
    online.socket.emit('save', profile || {});
  }

  function renderRemotePlayers(ctx, worldToScreen, scale) {
    if (online.offline || !online.ready) return;
    Object.values(online.players).forEach((p) => {
      const s = worldToScreen ? worldToScreen(p.x, p.y) : { x: p.x, y: p.y };
      const r = 18 * (scale || 1) * 1.3;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + r * 0.94, r * 0.82, r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.fillStyle = p.shirt_color || '#4CAF50';
      ctx.beginPath();
      ctx.arc(0, -r * 0.2, r * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.shorts_color || '#ffffff';
      ctx.fillRect(-r * 0.45, r * 0.1, r * 0.9, r * 0.35);
      const skin = '#ffd8b5';
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(0, -r * 0.6, r * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(-r * 0.15, -r * 0.68, r * 0.06, 0, Math.PI * 2);
      ctx.arc(r * 0.15, -r * 0.68, r * 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      ctx.lineWidth = 2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      const nick = p.nickname || 'Игрок';
      ctx.strokeText(nick, 0, -r * 1.25);
      ctx.fillText(nick, 0, -r * 1.25);
      ctx.restore();
    });
  }

  function updateOnlineStatus(text, color) {
    let el = document.getElementById('onlineStatus');
    if (!el) {
      el = document.createElement('div');
      el.id = 'onlineStatus';
      el.style.position = 'absolute';
      el.style.top = '10px';
      el.style.right = '10px';
      el.style.padding = '6px 12px';
      el.style.borderRadius = '10px';
      el.style.color = '#fff';
      el.style.fontWeight = 'bold';
      el.style.fontSize = '14px';
      el.style.zIndex = '100';
      el.style.pointerEvents = 'none';
      el.style.background = 'rgba(0,0,0,0.6)';
      el.style.border = '1px solid rgba(255,255,255,0.2)';
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.style.background = color || '#666';
  }

  function applyServerPlayerToLocal(serverPlayer) {
    if (serverPlayer.x !== undefined) state.player.x = serverPlayer.x;
    if (serverPlayer.y !== undefined) state.player.y = serverPlayer.y;
    if (serverPlayer.money !== undefined) state.money = serverPlayer.money;
    if (serverPlayer.energy !== undefined) state.energy = serverPlayer.energy;
    if (serverPlayer.shirt_color) state.shirtColor = serverPlayer.shirt_color;
    if (serverPlayer.shorts_color) state.shortsColor = serverPlayer.shorts_color;
    if (serverPlayer.hat_color) state.hatColor = serverPlayer.hat_color;
    if (serverPlayer.bathHatColor !== undefined) state.bathHatColor = serverPlayer.bathHatColor;
    if (serverPlayer.hatStyle) state.hatStyle = serverPlayer.hatStyle;
    if (serverPlayer.shoes_color) state.shoesColor = serverPlayer.shoes_color;
    if (serverPlayer.gloves_color) state.glovesColor = serverPlayer.gloves_color;
    if (serverPlayer.hair_style) state.hairId = serverPlayer.hair_style;
    if (serverPlayer.glasses_style) state.glassesStyle = serverPlayer.glasses_style;
    if (serverPlayer.nickname) state.nickname = serverPlayer.nickname;
    updateUI();
  }

  window.BanyaOnline = {
    connect: connectSocket,
    login: loginWithNickname,
    sync: syncPlayer,
    renderRemote: renderRemotePlayers,
    save: saveProfile,
    get ready() { return online.ready; },
    get myId() { return online.myId; },
    get players() { return online.players; },
    get offline() { return online.offline; }
  };

  window.addEventListener('beforeunload', () => {
    if (online.ready && online.socket && !online.offline) {
      online.socket.emit('save', {});
    }
  });

})();
