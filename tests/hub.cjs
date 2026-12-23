// Loopback SImulator WebNew test double. The BUZZ side uses the real SignalR client.
const { WebSocketServer } = require("ws");
const { once } = require("node:events");
async function hub(names = ["Лисы", "Коты", "Совы"]) {
  const wss = new WebSocketServer({
    host: "127.0.0.1",
    port: 0,
    path: "/sihost",
  });
  await once(wss, "listening");
  const seats = new Map(),
    presses = [];
  const send = (ws, obj) => ws.send(JSON.stringify(obj) + "\x1e");
  function signal(text, team) {
    for (const [name, ws] of seats)
      if (!team || team === name)
        send(ws, {
          type: 1,
          target: "Receive",
          arguments: [{ text, isSystem: true, sender: "@" }],
        });
  }
  wss.on("connection", (ws) => {
    ws.on("close", () => {
      for (const [n, h] of seats) if (ws === h) seats.delete(n);
    });
    ws.on("message", (raw) => {
      for (const packet of raw.toString().split("\x1e").filter(Boolean)) {
        const msg = JSON.parse(packet);
        const reply = (result) =>
          send(ws, { type: 3, invocationId: msg.invocationId, result });
        if (msg.protocol === "json") send(ws, {});
        if (msg.target === "TryGetGameInfo")
          reply({
            persons: names.map((name) => ({
              role: 1,
              name,
              isOnline: seats.has(name),
            })),
          });
        if (msg.target === "JoinGame2") {
          const { userName, gameId, role } = msg.arguments[0];
          let slot = names.indexOf(userName);
          if (slot === -1) slot = names.findIndex((n) => !seats.has(n));
          if (slot === -1 || seats.has(userName) || gameId !== 1 || role !== 1)
            reply(1);
          else {
            names[slot] = userName;
            seats.set(userName, ws);
            reply(0);
          }
        }
        if (msg.target === "SendMessage" && msg.arguments[0].text === "I") {
          const name = [...seats].find(([, h]) => ws === h)?.[0];
          presses.push(name);
          wss.emit("press", name);
        }
      }
    });
  });
  return {
    port: wss.address().port,
    seats,
    signal,
    presses,
    next: () => once(wss, "press", { signal: AbortSignal.timeout(3000) }),
    close() {
      for (const ws of wss.clients) ws.terminate();
      wss.close();
    },
  };
}
module.exports = hub;
