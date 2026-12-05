/**
 * client-online.js (часть 1)
 * Сетевой модуль для игры "Русская Баня".
 * Вставь этот скрипт в твой HTML ПОСЛЕ основного игрового скрипта.
 */

(() => {
  'use strict';

  const SERVER_URL = 'http://localhost:3000'; // <-- замени на адрес своего сервера

  const online = {
    socket: null,
    myId: null,
    connected: false,
    players: {},
    ready: false,
    lastSend: 0,
    sendInterval: 100
  };

  function connectSocket() {
    if (online.socket) return;
    online.socket = io(SERVER_URL, { transports: ['websocket', 'polling'] });

    online.socket.on('connect', () => {
      online.connected = true;
      console.log('[ONLINE] Connected', online.socket.id);
      updateOnlineStatus('Онлайн', '#4CAF50');
    });

    online.socket.on('disconnect', () => {
      online.connected = false;
      updateOnlineStatus('Офлайн', '#e53935');
    });

    online.socket.on('connect_error', (err) => {
      console.error('[ONLINE] Connect error', err.message);
      updateOnlineStatus('Ошибка сервера', '#e53935');
    });

    online.socket.on('joined', (data) => {
      if (!data || !data.ok) {
        console.error('[ONLINE] Join failed', data);
        return;
      }
      online.myId = data.playerId;
      online.ready = true;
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
        glasses_style: p.glasses_style || 'none'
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

  // Вход / регистрация по нику
  function loginWithNickname(nickname, onSuccess, onError) {
    if (!online.socket) connectSocket();
    if (!online.socket) return;
    online.socket.emit('join', { nickname }, (resp) => {
      if (resp && resp.ok) {
        online.myId = resp.playerId;
        online.ready = true;
        applyServerPlayerToLocal(resp.player);
        onSuccess && onSuccess(resp.player);
      } else {
        onError && onError(resp && resp.error ? resp.error : 'Ошибка входа');
      }
    });
  }

  // Отправка позиции серверу (вызывать из игрового цикла)
  function syncPlayer(localPlayer) {
    if (!online.ready || !online.socket || !localPlayer) return;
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

  // Сохранение профиля
  function saveProfile(profile) {
    if (!online.ready || !online.socket) return;
    online.socket.emit('save', profile || {});
  }

  // Отрисовка удалённых игроков (вызывать в render() после своего игрока)
  function renderRemotePlayers(ctx, worldToScreen, scale) {
    if (!online.ready) return;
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
    // Примени загруженные с сервера данные к локальному state.
    // Подставь свои имена переменных из основного кода:
    /*
    if (window.state) {
      if (serverPlayer.x !== undefined) window.state.player.x = serverPlayer.x;
      if (serverPlayer.y !== undefined) window.state.player.y = serverPlayer.y;
      if (serverPlayer.money !== undefined) window.state.money = serverPlayer.money;
      if (serverPlayer.energy !== undefined) window.state.energy = serverPlayer.energy;
      if (serverPlayer.shirt_color) window.state.shirtColor = serverPlayer.shirt_color;
      if (serverPlayer.shorts_color) window.state.shortsColor = serverPlayer.shorts_color;
      if (serverPlayer.hat_color) window.state.hatColor = serverPlayer.hat_color;
    }
    */
  }

  // Экспорт
  window.BanyaOnline = {
    connect: connectSocket,
    login: loginWithNickname,
    sync: syncPlayer,
    renderRemote: renderRemotePlayers,
    save: saveProfile,
    get ready() { return online.ready; },
    get myId() { return online.myId; },
    get players() { return online.players; }
  };

  window.addEventListener('beforeunload', () => {
    if (online.ready && online.socket) {
      online.socket.emit('save', {});
    }
  });

})();