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
    online.socket.on('guestsSync', (serverGuestsArr) => { if(window.state) window.state.guests = serverGuestsArr || []; });
    online.socket.on('guestUpdated', (updatedG) => {
      if(!window.state || !Array.isArray(window.state.guests)) return;
      const idx = window.state.guests.findIndex(x => x.id === updatedG.id);
      if(idx !== -1) Object.assign(window.state.guests[idx], updatedG);
      else window.state.guests.push(updatedG);
    });
  }
  function loginWithNickname(nickname, userId, onSuccess, onError){
    if(!online.socket) connectSocket();
    let tgIdVal = null;
    try {
      if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe && window.Telegram.WebApp.initDataUnsafe.user) {
        tgIdVal = window.Telegram.WebApp.initDataUnsafe.user.id || null;
      }
    } catch(e) {}
    let localId = null;
    try { localId = localStorage.getItem('banya_player_id'); } catch(e) {}
    const finalUserId = userId || localId;

    online.socket.emit('join', { nickname, id: finalUserId, tgId: tgIdVal, room: window.state ? window.state.room : 'lobby' }, (resp) => {
      if(resp && resp.ok){
        online.myId = resp.playerId; online.ready = true; online.offline = false;
        if(resp.players && typeof resp.players === 'object') {
          for(const [pid, pdata] of Object.entries(resp.players)) {
            if(pid !== online.myId) online.players[pid] = pdata;
          }
        }
        if(resp.guests && window.state) window.state.guests = resp.guests;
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
      const s = worldToScreen(p.x, p.y);
      const r = 18 * scale * 1.3;

      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + r * 0.94, r * 0.82, r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(s.x, s.y);
      const headSize = r * 0.80, torsoW = r * 1.02, torsoH = r * 1.24, limbW = r * 0.34, limbH = r * 1.02, skin = '#ffd8b5';
      
      // Draw remote player body/clothes simply
      ctx.fillStyle = p.shirt_color || '#2e7d32';
      ctx.beginPath();
      ctx.ellipse(0, 0, torsoW * 0.5, torsoH * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Head
      const headCY = -torsoH * 0.42 - headSize * 0.5;
      const headGrad = ctx.createRadialGradient(-headSize * 0.2, headCY - headSize * 0.2, headSize * 0.1, 0, headCY, headSize * 0.58);
      headGrad.addColorStop(0, '#ffe8d2');
      headGrad.addColorStop(1, skin);
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.arc(0, headCY, headSize * 0.54, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Nickname tag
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
    get ready(){ return online.ready; },
    get myId(){ return online.myId; },
    get players(){ return online.players; },
    get offline(){ return online.offline; }
  };
})();