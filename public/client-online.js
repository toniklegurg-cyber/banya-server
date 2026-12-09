(() => {
  'use strict';
  const SERVER_URL = window.BANYA_SERVER_URL || (location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? 'http://localhost:3000' : '');
  const online = { socket: null, myId: null, connected: false, ready: false, offline: false, players: {} };
  function connectSocket(){
    if(online.socket) return;
    online.socket = io(SERVER_URL, { transports: ['websocket', 'polling'], timeout: 55000, reconnection: true });
    online.socket.on('connect', () => { online.connected = true; online.ready = true; online.offline = false; });
    online.socket.on('disconnect', () => { online.connected = false; online.ready = false; });
    online.socket.on('joined', (data) => { if(!data || !data.ok) return; online.myId = data.playerId; online.ready = true; online.offline = false; });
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
    online.socket.emit('join', { nickname, id: userId, room: 'lobby' }, (resp) => {
      if(resp && resp.ok){
        online.myId = resp.playerId; online.ready = true; online.offline = false;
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
  function renderRemotePlayers(ctx, worldToScreen, scale){}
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