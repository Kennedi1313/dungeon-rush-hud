import { openRoomSocket, type RoomAccess, type RoomState } from "./room-client";

type Callbacks = {
  status: (value: string) => void;
  receive: (room: RoomState) => void;
  ready?: () => void;
};

// The same lifecycle runs on the host and on phones returning from standby.
export function connectRoom(access: RoomAccess, callbacks: Callbacks) {
  let socket: WebSocket | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  let failures = 0;
  let lastReply = Date.now();
  let lastPayload = "";

  function schedule() {
    if (stopped || retry) return;
    callbacks.status(navigator.onLine ? "Reconectando" : "Sem rede");
    retry = setTimeout(connect, Math.min(1000 * 2 ** failures++, 12000));
  }

  function disconnect() {
    const previous = socket;
    socket = undefined;
    previous?.close();
  }

  function connect() {
    clearTimeout(retry);
    retry = undefined;
    if (stopped || socket) return;
    if (!navigator.onLine) return schedule();
    lastReply = Date.now();
    lastPayload = "";
    let peer: WebSocket;
    try {
      peer = openRoomSocket(access);
    } catch {
      schedule();
      return;
    }
    socket = peer;
    let authenticated = false;
    peer.onmessage = (event) => {
      if (socket !== peer) return;
      lastReply = Date.now();
      if (event.data === "PONG") return;
      if (event.data === "SESSION_REPLACED") {
        stop();
        callbacks.status("Sala aberta em outra aba");
        return;
      }
      let room: RoomState;
      try {
        room = JSON.parse(event.data);
      } catch {
        return;
      }
      if (room?.type !== "ROOM_STATE" || room.roomCode !== access.roomCode) return;
      failures = 0;
      callbacks.status("Conectado");
      callbacks.receive(room);
      if (!authenticated) {
        authenticated = true;
        callbacks.ready?.();
      }
    };
    peer.onclose = (event) => {
      if (socket !== peer) return;
      socket = undefined;
      if (event.code === 4404 || event.code === 4409) {
        stop();
        callbacks.status(event.code === 4409 ? "Sala aberta em outra aba" : "Sala expirada");
      } else schedule();
    };
    peer.onerror = () => peer.close();
  }

  function check() {
    if (stopped) return;
    if (socket && Date.now() - lastReply > 25000) {
      callbacks.status("Reconectando");
      disconnect();
    }
    if (!socket) connect();
    else if (socket.readyState === WebSocket.OPEN) socket.send("PING");
  }
  function offline() {
    disconnect();
    schedule();
  }
  function visible() {
    if (!document.hidden) check();
  }
  function stop() {
    stopped = true;
    clearTimeout(retry);
    clearInterval(heartbeat);
    window.removeEventListener("online", check);
    window.removeEventListener("offline", offline);
    window.removeEventListener("pageshow", check);
    document.removeEventListener("visibilitychange", visible);
    disconnect();
  }
  const heartbeat = setInterval(() => {
    if (socket) check();
  }, 10000);
  window.addEventListener("online", check);
  window.addEventListener("offline", offline);
  window.addEventListener("pageshow", check);
  document.addEventListener("visibilitychange", visible);
  connect();

  return {
    stop,
    play(payload:unknown){
      if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify({type:"PLAY",payload}));
    },
    publish(payload: unknown) {
      if (socket?.readyState !== WebSocket.OPEN || access.role !== "MASTER") return;
      const message = JSON.stringify({ type: "SYNC_VIEW", payload });
      if (message === lastPayload) return;
      socket.send(message);
      lastPayload = message;
    },
  };
}
