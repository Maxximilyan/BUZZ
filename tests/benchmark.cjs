// Measure WebSocket JSON traffic, not timing or transport overhead.
const { startBuzzServer } = require("../dist/server");
const { once } = require("node:events");
const WebSocket = require("ws");
const assert = require("node:assert/strict");

async function benchmark(count) {
  const server = await startBuzzServer({
    port: 32000 + Math.floor(Math.random() * 20000),
    resetHotkey: "F9",
    onResetHotkeyChange: () => false,
  });
  async function open(role) {
    const ws = new WebSocket(
      server.hostUrl.replace("http:", "ws:").replace("/host", "/ws"),
      { origin: new URL(server.hostUrl).origin },
    );
    await once(ws, "open");
    const send = (data) => ws.send(JSON.stringify(data));
    const client = { socket: ws, send, bytes: 0, messages: 0, buzzes: [] };
    ws.on("message", (raw) => {
      client.bytes += raw.length;
      client.messages++;
      const msg = JSON.parse(raw);
      if (msg.type === "state") client.buzzes = msg.buzzes;
      if (msg.type === "standings") {
        assert.equal(msg.from, client.buzzes.length);
        client.buzzes.push(...msg.buzzes);
      }
      if (msg.type === "pong") ws.emit("drained");
      ws.emit("update", msg);
    });
    client.next = async () =>
      (await once(ws, "update", { signal: AbortSignal.timeout(3000) }))[0];
    send({ type: "hello", role, incremental: true });
    await client.next();
    return client;
  }
  try {
    const players = await Promise.all(
      Array.from({ length: count }, async (_, i) => {
        const p = await open("player");
        p.send({ type: "join", name: "Player " + (i + 1) });
        await p.next();
        return p;
      }),
    );
    const host = await open("host"),
      overlay = await open("overlay");
    host.bytes = overlay.bytes = host.messages = overlay.messages = 0;
    // Wait for each place so coalescing doesn't mask repeated work.
    for (const [i, p] of players.entries()) {
      p.send({ type: "buzz", round: 1 });
      while (host.buzzes.length <= i) await host.next();
      assert.equal(host.buzzes[i].playerName, "Player " + (i + 1));
    }
    // Drain the overlay before reading totals.
    const drained = once(overlay.socket, "drained", {
      signal: AbortSignal.timeout(3000),
    });
    overlay.send({ type: "ping" });
    await drained;
    assert.deepEqual(overlay.buzzes, host.buzzes.slice(0, 3));
    console.log({
      players: count,
      hostBytes: host.bytes,
      hostMessages: host.messages,
      overlayMessages: overlay.messages - 1,
    });
  } finally {
    await server.close();
  }
}
(async () => {
  for (const n of [8, 32, 64]) await benchmark(n);
})();
