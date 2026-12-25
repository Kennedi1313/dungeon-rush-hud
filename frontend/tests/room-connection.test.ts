import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { connectRoom } from "../src/features/room/room-connection";

const peers: FakeSocket[] = [];
class FakeSocket {
  static OPEN = 1;
  readyState = 1;
  addEventListener = vi.fn();
  send = vi.fn();
  close = vi.fn();
  onclose?: (event: { code: number }) => void;
  onmessage?: (event: { data: string }) => void;
  constructor() {
    peers.push(this);
  }
  snapshot() {
    this.onmessage?.({ data: JSON.stringify({ type: "ROOM_STATE", roomCode: "ABC234" }) });
  }
}
const access = { roomCode: "ABC234", token: "test", role: "MASTER" } as const;
beforeEach(() => {
  vi.useFakeTimers();
  peers.length = 0;
  vi.stubGlobal(
    "window",
    Object.assign(new EventTarget(), { location: { protocol: "http:", hostname: "localhost" } }),
  );
  vi.stubGlobal("document", new EventTarget());
  vi.stubGlobal("navigator", { onLine: true });
  vi.stubGlobal("WebSocket", FakeSocket);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("republica o estado após perder respostas e ignora o socket anterior", () => {
  const receive = vi.fn();
  const channel = connectRoom(access, {
    status: vi.fn(),
    receive,
    ready: () => channel.publish({ phase: "BATTLE" }),
  });
  peers[0].snapshot();
  peers[0].snapshot();
  expect(peers[0].send).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(30000);
  expect(peers[0].close).toHaveBeenCalled();
  expect(peers).toHaveLength(2);
  peers[0].snapshot();
  peers[1].snapshot();
  expect(receive).toHaveBeenCalledTimes(3);
  expect(peers[1].send).toHaveBeenCalledTimes(1);
  channel.stop();
  expect(vi.getTimerCount()).toBe(0);
});

it("não publica como espectador nem insiste em sala expirada", () => {
  const status = vi.fn();
  const channel = connectRoom({ ...access, role: "VIEWER" }, { status, receive: vi.fn() });
  channel.publish({ phase: "BATTLE" });
  expect(peers[0].send).not.toHaveBeenCalled();
  peers[0].onclose?.({ code: 4404 });
  vi.advanceTimersByTime(60000);
  expect(peers).toHaveLength(1);
  expect(status).toHaveBeenLastCalledWith("Sala expirada");
  expect(vi.getTimerCount()).toBe(0);
});

it("não disputa a sala com outra aba que retomou a sessão", () => {
  const status = vi.fn();
  const channel = connectRoom(access, { status, receive: vi.fn() });
  peers[0].snapshot();
  peers[0].onclose?.({ code: 4409 });
  vi.advanceTimersByTime(60000);
  expect(peers).toHaveLength(1);
  expect(status).toHaveBeenLastCalledWith("Sala aberta em outra aba");
  channel.stop();
});

it("encerra a aba antiga mesmo se o proxy descartar o código de fechamento", () => {
  const status = vi.fn();
  const channel = connectRoom(access, { status, receive: vi.fn() });
  peers[0].snapshot();
  peers[0].onmessage?.({data:"SESSION_REPLACED"});
  peers[0].onclose?.({code:1006});
  vi.advanceTimersByTime(60000);
  expect(peers).toHaveLength(1);
  expect(status).toHaveBeenLastCalledWith("Sala aberta em outra aba");
  channel.stop();
});
