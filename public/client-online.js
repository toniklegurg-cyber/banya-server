(() => {
  'use strict';
  const SERVER_URL = window.BANYA_SERVER_URL ||
    (location.hostname === 'localhost' || location.hostname === '127.0.0.1'
      ? 'http://localhost:3000'
      : '');
  const online = { socket: null, myId: null, connected: false, players: {}, ready: false, offline: false, lastSend: 0, sendInterval: 45, connectStart: 0 };
  let offlineTimer = null;

  function checkOfflineButtonVisibility() {
    const offlineBtn = document.getElementById('offlineLoginBtn');
    if (!offlineBtn) return;
    if (!online.connected && !online.ready) {
      if (!offlineTimer) {
        offlineTimer = setTimeout(() => {
          if (!online.connected && !online.ready) {
            offlineBtn.classList.remove('hidden');
          }
        }, 10000);
      }
    } else {
      if (offlineTimer) { clearTimeout(offlineTimer); offlineTimer = null; }
      offlineBtn.classList.add('hidden');
    }
  }

  function connectSocket(){
    if(online.socket) return;
    online.connectStart = Date.now();
    online.socket = io(SERVER_URL, { transports: ['websocket', 'polling'], timeout: 55000, reconnection: true, reconnectionAttempts: 10 });
    online.socket.on('connect', () => { online.connected = true; online.ready = true; online.offline = false; updateOnlineStatus('Онлайн', '#4CAF50'); checkOfflineButtonVisibility(); });
    online.socket.on('disconnect', () => { online.connected = false; online.ready = false; if(!online.offline) updateOnlineStatus('Офлайн', '#e53935'); checkOfflineButtonVisibility(); });
    online.socket.on('connect_error', (err) => { checkOfflineButtonVisibility(); if(!online.offline && Date.now() - online.connectStart > 55000) goOffline('Сервер засыпает. Подождите и обновите страницу.'); });
    checkOfflineButtonVisibility();
    setTimeout(checkOfflineButtonVisibility, 100);
    setTimeout(checkOfflineButtonVisibility, 5000);
    setTimeout(checkOfflineButtonVisibility, 10000);
    online.socket.on('joined', (data) => { if(!data || !data.ok) return; online.myId = data.playerId; online.ready = true; online.offline = false; applyServerPlayerToLocal(data.player); });
    online.socket.on('playerJoined', (p) => {
      if(p.id === online.myId) return;
      online.players[p.id] = {
        x: p.x, y: p.y, targetX: p.x, targetY: p.y, dir: p.dir || 0, action: p.action || 'idle', room: p.room || 'lobby',
        nickname: p.nickname,
        shirt_color: p.shirt_color || '#4CAF50', shirt_style: p.shirt_style || 'classic',
        shorts_color: p.shorts_color || '#ffffff', shorts_style: p.shorts_style || 'classic',
        hat_color: p.hat_color || '#ffffff', hat_style: p.hat_style || 'classic',
        shoes_color: p.shoes_color || 'none', shoes_style: p.shoes_style || 'classic',
        gloves_color: p.gloves_color || 'none', gloves_style: p.gloves_style || 'classic',
        hair_style: p.hair_style || 'none', glasses_style: p.glasses_style || 'none',
        broom_state: p.broom_state || 'none', is_whipping: p.is_whipping || false,
        lying_mode: p.lying_mode || 'vertical', head_side: p.head_side || 'top',
        money: p.money || 10, energy: p.energy || 100
      };
    });
    online.socket.on('playerMoved', (p) => {
      if(p.id === online.myId) return;
      if(!online.players[p.id]) {
        online.players[p.id] = { nickname:'Игрок', x: p.x, y: p.y, targetX: p.x, targetY: p.y, dir:0, action:'idle', room: p.room || 'lobby' };
      }
      const remote = online.players[p.id];
      if (p.x !== undefined && p.y !== undefined) {
        remote.targetX = p.x;
        remote.targetY = p.y;
        if (Math.hypot(remote.targetX - remote.x, remote.targetY - remote.y) > 250 || remote.room !== (p.room || remote.room)) {
          remote.x = remote.targetX;
          remote.y = remote.targetY;
        }
      }
      if (p.dir !== undefined) remote.dir = p.dir;
      if (p.action !== undefined) remote.action = p.action;
      if (p.room !== undefined) remote.room = p.room;
      if (p.shirt_color !== undefined) remote.shirt_color = p.shirt_color;
      if (p.shorts_color !== undefined) remote.shorts_color = p.shorts_color;
      if (p.hat_color !== undefined) remote.hat_color = p.hat_color;
      if (p.shoes_color !== undefined) remote.shoes_color = p.shoes_color;
      if (p.gloves_color !== undefined) remote.gloves_color = p.gloves_color;
      if (p.hair_style !== undefined) remote.hair_style = p.hair_style;
      if (p.glasses_style !== undefined) remote.glasses_style = p.glasses_style;
      if (p.broom_state !== undefined) remote.broom_state = p.broom_state;
      if (p.is_whipping !== undefined) remote.is_whipping = p.is_whipping;
      if (p.lying_mode !== undefined) remote.lying_mode = p.lying_mode;
      if (p.head_side !== undefined) remote.head_side = p.head_side;
    });
    online.socket.on('playerRoomChanged', (p) => {
      if(p.id === online.myId) return;
      if(!online.players[p.id]) online.players[p.id] = { nickname:'Игрок', x:0, y:0, dir:0, action:'idle', room: p.room || 'lobby' };
      Object.assign(online.players[p.id], p);
    });
    online.socket.on('playerAction', (p) => {
      if(p.id === online.myId) return;
      if(!online.players[p.id]) online.players[p.id] = { nickname:'Игрок', x:0, y:0, dir:0, action:'idle', room: p.room || 'lobby' };
      Object.assign(online.players[p.id], p);
    });
    online.socket.on('guestsSync', (serverGuestsArr) => {
      if(!window.state) return;
      if(window.BanyaOnline && !window.BanyaOnline.offline) {
        if (!Array.isArray(window.state.guests)) {
          window.state.guests = serverGuestsArr || [];
          return;
        }
        const incoming = serverGuestsArr || [];
        const incomingMap = new Map(incoming.map(g => [g.id, g]));

        for (let i = window.state.guests.length - 1; i >= 0; i--) {
          const localG = window.state.guests[i];
          if (incomingMap.has(localG.id)) {
            const incG = incomingMap.get(localG.id);
            const isBusyByMe = localG.busyBy === online.myId || localG === window.state.steamSession?.guestId;
            if (!isBusyByMe) {
              // Smoothly interpolate or preserve ongoing movement path if destination is same/similar,
              // or only update non-movement state / server authoritative properties to avoid stuttering/looping.
              localG.room = incG.room !== undefined ? incG.room : localG.room;
              localG.name = incG.name !== undefined ? incG.name : localG.name;
              localG.gender = incG.gender !== undefined ? incG.gender : localG.gender;
              localG.clothed = incG.clothed !== undefined ? incG.clothed : localG.clothed;
              localG.action = incG.action !== undefined ? incG.action : localG.action;
              if (incG.x !== undefined && incG.y !== undefined) {
                // If distance is large or room changed, snap to position; otherwise interpolate towards server position
                const dist = Math.hypot(incG.x - localG.x, incG.y - localG.y);
                if (dist > 120 || localG.room !== incG.room) {
                  localG.x = incG.x;
                  localG.y = incG.y;
                } else if (dist > 8 && (!localG.path || localG.path.length === 0)) {
                  localG.targetX = incG.x;
                  localG.targetY = incG.y;
                }
              }
            } else {
              localG.room = incG.room !== undefined ? incG.room : localG.room;
              localG.name = incG.name !== undefined ? incG.name : localG.name;
            }
            incomingMap.delete(localG.id);
          } else {
            if (localG.busyBy !== online.myId) {
              window.state.guests.splice(i, 1);
            }
          }
        }
        for (const [id, incG] of incomingMap.entries()) {
          window.state.guests.push(incG);
        }
      }
    });
    online.socket.on('guestUpdated', (updatedG) => {
      if(!window.state || !Array.isArray(window.state.guests)) return;
      const g = window.state.guests.find(x => x.id === updatedG.id);
      if(g) {
        Object.assign(g, updatedG);
      } else {
        window.state.guests.push(updatedG);
      }
    });
    online.socket.on('guestLocked', (data) => {
      if(!window.state || !Array.isArray(window.state.guests)) return;
      const g = window.state.guests.find(x => x.id === data.guestId);
      if(g) g.busyBy = data.busyBy;
    });
    online.socket.on('playerProfileUpdated', (p) => {
      if(p.id === online.myId) return;
      if(!online.players[p.id]) online.players[p.id] = { nickname:'Игрок', x:0, y:0, dir:0, action:'idle', room: p.room || 'lobby' };
      Object.assign(online.players[p.id], p);
    });
    online.socket.on('starPurchaseSuccess', (data) => {
      if(!window.state) return;
      if(data.newMoney !== undefined) {
        window.state.money = data.newMoney;
      } else if(data.addedCoins) {
        window.state.money += data.addedCoins;
      }
      if(data.itemId && !window.state.purchasedIds.has(data.itemId)) {
        window.state.purchasedIds.add(data.itemId);
      }
      if(typeof updateUI === 'function') updateUI();
      if(typeof syncCurrentProfileToServer === 'function') syncCurrentProfileToServer();
    });
    }
  function goOffline(msg){ online.offline = true; online.ready = true; updateOnlineStatus(msg || 'Офлайн', '#666'); }
  function checkPlayerExists(userId, cb) {
    if(!online.socket) connectSocket(); if(!online.socket) return cb && cb(null);
    online.socket.emit('checkPlayer', { id: userId }, (resp) => {
      if (resp && resp.ok && resp.exists) {
        cb && cb(resp.player);
      } else {
        cb && cb(null);
      }
    });
  }
  function loginWithNickname(nickname, userId, onSuccess, onError){
    if(!online.socket) connectSocket(); if(!online.socket) return;
    const currentRoom = window.state ? window.state.room : 'lobby';
    online.socket.emit('join', { nickname, id: userId, room: currentRoom }, (resp) => {
      if(resp && resp.ok){
        online.myId = resp.playerId; online.ready = true; online.offline = false;
        applyServerPlayerToLocal(resp.player);
        onSuccess && onSuccess(resp.player, resp);
      } else {
        onError && onError(resp && resp.error ? resp.error : 'Ошибка входа');
      }
    });
  }
  function syncPlayer(localPlayer){
    if(online.offline || !online.ready || !online.socket || !localPlayer) return;
    const now = Date.now();
    if(now - online.lastSend < online.sendInterval) return;
    online.lastSend = now;
    online.socket.emit('move', {
      x: localPlayer.x !== undefined ? localPlayer.x : 0,
      y: localPlayer.y !== undefined ? localPlayer.y : 0,
      dir: localPlayer.dir !== undefined ? localPlayer.dir : 0,
      action: localPlayer.action || 'idle',
      room: window.state ? window.state.room : 'lobby',
      shirt_color: window.state ? window.state.shirtColor : undefined,
      shirt_style: window.state ? window.state.shirtStyle : undefined,
      shorts_color: window.state ? window.state.shortsColor : undefined,
      shorts_style: window.state ? window.state.shortsStyle : undefined,
      hat_color: window.state ? window.state.hatColor : undefined,
      hat_style: window.state ? window.state.hatStyle : undefined,
      shoes_color: window.state ? window.state.shoesColor : undefined,
      shoes_style: window.state ? window.state.shoesStyle : undefined,
      gloves_color: window.state ? window.state.glovesColor : undefined,
      gloves_style: window.state ? window.state.glovesStyle : undefined,
      hair_style: window.state ? window.state.hairId : undefined,
      glasses_style: window.state ? window.state.glassesColor : undefined,
      broom_state: window.state ? window.state.player.broomState : undefined,
      is_whipping: window.state ? (window.state.gameTime < window.state.player.whippingUntil) : undefined,
      lying_mode: window.state ? window.state.player.lastLyingMode : undefined,
      head_side: window.state ? window.state.player.lastHeadSide : undefined,
      money: window.state ? window.state.money : undefined,
      energy: window.state ? window.state.energy : undefined
    });
  }
  function notifyRoomChange(roomName, localPlayer){
    if(online.offline || !online.ready || !online.socket) return;
    online.socket.emit('roomChange', {
      room: roomName,
      x: localPlayer ? localPlayer.x : 0,
      y: localPlayer ? localPlayer.y : 0,
      dir: localPlayer ? localPlayer.dir : 0,
      action: localPlayer ? localPlayer.action : 'idle',
      shirt_color: window.state ? window.state.shirtColor : undefined,
      shirt_style: window.state ? window.state.shirtStyle : undefined,
      shorts_color: window.state ? window.state.shortsColor : undefined,
      shorts_style: window.state ? window.state.shortsStyle : undefined,
      hat_color: window.state ? window.state.hatColor : undefined,
      hat_style: window.state ? window.state.hatStyle : undefined,
      shoes_color: window.state ? window.state.shoesColor : undefined,
      shoes_style: window.state ? window.state.shoesStyle : undefined,
      gloves_color: window.state ? window.state.glovesColor : undefined,
      gloves_style: window.state ? window.state.glovesStyle : undefined,
      hair_style: window.state ? window.state.hairId : undefined,
      glasses_style: window.state ? window.state.glassesColor : undefined,
      broom_state: window.state ? window.state.player.broomState : undefined,
      is_whipping: window.state ? (window.state.gameTime < window.state.player.whippingUntil) : undefined,
      lying_mode: window.state ? window.state.player.lastLyingMode : undefined,
      head_side: window.state ? window.state.player.lastHeadSide : undefined
    });
  }
  function saveProfile(profile){
    if(online.offline || !online.ready || !online.socket) return;
    online.socket.emit('save', profile || {});
    if(online.socket) online.socket.emit('profileUpdated', profile || {});
  }
  function renderRemotePlayers(ctx, worldToScreen, scale){
    if(online.offline || !online.ready) return;
    const currentRoom = window.state ? window.state.room : 'lobby';
    Object.values(online.players).forEach((p) => {
      const pRoom = p.room || 'lobby';
      if (pRoom !== currentRoom) return;

      if (p.targetX !== undefined && p.targetY !== undefined) {
        p.x += (p.targetX - p.x) * 0.25;
        p.y += (p.targetY - p.y) * 0.25;
      }

      const s = worldToScreen ? worldToScreen(p.x, p.y) : { x: p.x, y: p.y };
      const r = 18 * (scale || 1) * 1.3;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + r*0.94, r*0.82, r*0.3, 0, 0, Math.PI*2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(s.x, s.y);
      const isWhipping = !!p.is_whipping;
      const broomState = p.broom_state || 'none';

      const backup = {
        dir: window.state.player.dir,
        action: window.state.player.action,
        shirtColor: window.state.shirtColor,
        shortsColor: window.state.shortsColor,
        hatColor: window.state.hatColor,
        bathHatColor: window.state.bathHatColor,
        hatStyle: window.state.hatStyle,
        shoesColor: window.state.shoesColor,
        glovesColor: window.state.glovesColor,
        hairId: window.state.hairId,
        glassesColor: window.state.glassesColor,
        broomState: window.state.player.broomState,
        lastLyingMode: window.state.player.lastLyingMode,
        lastHeadSide: window.state.player.lastHeadSide
      };

      try {
        window.state.player.dir = p.dir !== undefined ? p.dir : 0;
        window.state.player.action = p.action || 'idle';
        window.state.shirtColor = p.shirt_color !== undefined ? p.shirt_color : (p.shirtColor || window.state.shirtColor);
        window.state.shortsColor = p.shorts_color !== undefined ? p.shorts_color : (p.shortsColor || window.state.shortsColor);
        window.state.hatColor = p.hat_color !== undefined ? p.hat_color : (p.hatColor || window.state.hatColor);
        window.state.bathHatColor = p.bath_hat_color !== undefined ? p.bath_hat_color : (p.bathHatColor || window.state.bathHatColor);
        window.state.hatStyle = p.hat_style !== undefined ? p.hat_style : (p.hatStyle || window.state.hatStyle);
        window.state.shoesColor = p.shoes_color !== undefined ? p.shoes_color : (p.shoesColor || window.state.shoesColor);
        window.state.glovesColor = p.gloves_color !== undefined ? p.gloves_color : (p.glovesColor || window.state.glovesColor);
        window.state.hairId = p.hair_style !== undefined ? p.hair_style : (p.hairId || window.state.hairId);
        window.state.glassesColor = p.glasses_style !== undefined ? p.glasses_style : (p.glassesColor || window.state.glassesColor);
        window.state.player.broomState = broomState;
        window.state.player.lastLyingMode = p.lying_mode || 'vertical';
        window.state.player.lastHeadSide = p.head_side || 'top';

        if (window.BanyaDraw) {
          if (p.action === 'lying') {
            window.BanyaDraw.lying(r, window.state.player.lastLyingMode, window.state.player.lastHeadSide, isWhipping);
          } else if (p.action === 'eating') {
            window.BanyaDraw.eating(r, p.foodEmoji || '🍔');
          } else if (p.action === 'sitting') {
            window.BanyaDraw.seated(r, isWhipping);
          } else {
            window.BanyaDraw.standing(r, isWhipping);
          }
        }
      } finally {
        window.state.player.dir = backup.dir;
        window.state.player.action = backup.action;
        window.state.shirtColor = backup.shirtColor;
        window.state.shortsColor = backup.shortsColor;
        window.state.hatColor = backup.hatColor;
        window.state.bathHatColor = backup.bathHatColor;
        window.state.hatStyle = backup.hatStyle;
        window.state.shoesColor = backup.shoesColor;
        window.state.glovesColor = backup.glovesColor;
        window.state.hairId = backup.hairId;
        window.state.glassesColor = backup.glassesColor;
        window.state.player.broomState = backup.broomState;
        window.state.player.lastLyingMode = backup.lastLyingMode;
        window.state.player.lastHeadSide = backup.lastHeadSide;
      }

      if (p.nickname) {
        ctx.save();
        ctx.font = `bold ${11 * (scale || 1)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.strokeStyle = 'rgba(0,0,0,0.75)';
        ctx.lineWidth = 2.5 * (scale || 1);
        ctx.fillStyle = '#fff';
        const nickOffset = -r * 1.25 * 1.3;
        ctx.strokeText(p.nickname, 0, nickOffset);
        ctx.fillText(p.nickname, 0, nickOffset);
        ctx.restore();
      }
      ctx.restore();
    });
  }
  function updateOnlineStatus(text, color){
    let el = document.getElementById('onlineStatus');
    if(!el){
      el = document.createElement('div');
      el.id = 'onlineStatus';
      el.style.position = 'absolute';
      el.style.top = '10px';
      el.style.right = '10px';
      el.style.width = '14px';
      el.style.height = '14px';
      el.style.borderRadius = '50%';
      el.style.padding = '0';
      el.style.zIndex = '100';
      el.style.pointerEvents = 'auto';
      el.style.boxShadow = '0 0 6px rgba(0,0,0,0.6)';
      el.style.border = '1px solid rgba(255,255,255,0.4)';
      document.body.appendChild(el);
    }
    el.title = text;
    el.style.background = color || '#666';
  }
  function applyServerPlayerToLocal(serverPlayer){
    if(window.state && serverPlayer){
      // НЕ перезаписываем координаты x, y и комнату room при старте — игрок всегда спавнится в центре комнаты отдыха
      if(serverPlayer.money !== undefined) window.state.money = serverPlayer.money;
      if(serverPlayer.energy !== undefined) window.state.energy = serverPlayer.energy;
      if(serverPlayer.shirt_color) window.state.shirtColor = serverPlayer.shirt_color;
      if(serverPlayer.shirt_style) window.state.shirtStyle = serverPlayer.shirt_style;
      if(serverPlayer.shorts_color) window.state.shortsColor = serverPlayer.shorts_color;
      if(serverPlayer.shorts_style) window.state.shortsStyle = serverPlayer.shorts_style;
      if(serverPlayer.hat_color) window.state.hatColor = serverPlayer.hat_color;
      if(serverPlayer.hat_style) window.state.hatStyle = serverPlayer.hat_style;
      if(serverPlayer.shoes_color) window.state.shoesColor = serverPlayer.shoes_color;
      if(serverPlayer.shoes_style) window.state.shoesStyle = serverPlayer.shoes_style;
      if(serverPlayer.gloves_color) window.state.glovesColor = serverPlayer.gloves_color;
      if(serverPlayer.gloves_style) window.state.glovesStyle = serverPlayer.gloves_style;
      if(serverPlayer.hair_style) window.state.hairId = serverPlayer.hair_style;
      if(serverPlayer.glasses_style) window.state.glassesColor = serverPlayer.glasses_style;
      if(serverPlayer.purchased_ids && Array.isArray(serverPlayer.purchased_ids)) {
        window.state.purchasedIds = new Set(serverPlayer.purchased_ids);
      }
    }
  }
  function lockGuest(guestId, onSuccess){
    if(online.offline || !online.ready || !online.socket) { onSuccess && onSuccess(); return; }
    online.socket.emit('guestLock', { guestId, busyBy: online.myId });
    onSuccess && onSuccess();
  }
  function unlockGuest(guestId){
    if(online.offline || !online.ready || !online.socket) return;
    online.socket.emit('guestUnlock', { guestId });
  }
  function updateGuestOnServer(guestData){
    if(online.offline || !online.ready || !online.socket) return;
    online.socket.emit('guestAction', guestData);
  }
  function spawnGuestOnServer(guestData){
    if(online.offline || !online.ready || !online.socket) return;
    online.socket.emit('guestSpawn', guestData);
  }
  window.BanyaOnline = { connect: connectSocket, checkPlayer: checkPlayerExists, login: loginWithNickname, sync: syncPlayer, renderRemote: renderRemotePlayers, save: saveProfile, lockGuest, unlockGuest, updateGuest: updateGuestOnServer, guestSpawn: spawnGuestOnServer, get ready(){ return online.ready; }, get myId(){ return online.myId; }, get players(){ return online.players; }, get offline(){ return online.offline; } };
  window.addEventListener('beforeunload', () => {
    if(online.ready && online.socket && !online.offline) {
      if (typeof window.syncCurrentProfileToServer === 'function') {
        window.syncCurrentProfileToServer();
      } else if (typeof saveProfile === 'function' && window.state) {
        saveProfile({
          x: window.state.player.x,
          y: window.state.player.y,
          dir: window.state.player.dir,
          action: window.state.player.action,
          money: window.state.money,
          energy: window.state.energy,
          shirt_color: window.state.shirtColor,
          shirt_style: window.state.shirtStyle,
          shorts_color: window.state.shortsColor,
          shorts_style: window.state.shortsStyle,
          hat_color: window.state.hatColor,
          hat_style: window.state.hatStyle,
          shoes_color: window.state.shoesColor,
          shoes_style: window.state.shoesStyle,
          gloves_color: window.state.glovesColor,
          gloves_style: window.state.glovesStyle,
          hair_style: window.state.hairId,
          glasses_style: window.state.glassesColor,
          broom_state: window.state.player.broomState,
          purchased_ids: Array.from(window.state.purchasedIds || [])
        });
      }
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if(online.ready && online.socket && !online.offline) {
        if (typeof window.syncCurrentProfileToServer === 'function') {
          window.syncCurrentProfileToServer();
        } else if (typeof saveProfile === 'function' && window.state) {
          saveProfile({
            x: window.state.player.x,
            y: window.state.player.y,
            dir: window.state.player.dir,
            action: window.state.player.action,
            money: window.state.money,
            energy: window.state.energy,
            shirt_color: window.state.shirtColor,
            shirt_style: window.state.shirtStyle,
            shorts_color: window.state.shortsColor,
            shorts_style: window.state.shortsStyle,
            hat_color: window.state.hatColor,
            hat_style: window.state.hatStyle,
            shoes_color: window.state.shoesColor,
            shoes_style: window.state.shoesStyle,
            gloves_color: window.state.glovesColor,
            gloves_style: window.state.glovesStyle,
            hair_style: window.state.hairId,
            glasses_style: window.state.glassesColor,
            broom_state: window.state.player.broomState,
            purchased_ids: Array.from(window.state.purchasedIds || [])
          });
        }
      }
    }
  });

  if (window.Telegram && window.Telegram.WebApp && typeof window.Telegram.WebApp.onEvent === 'function') {
    window.Telegram.WebApp.onEvent('viewportChanged', () => {
      if (online.ready && online.socket && !online.offline) {
        if (typeof window.syncCurrentProfileToServer === 'function') {
          window.syncCurrentProfileToServer();
        }
      }
    });
  }
})();
