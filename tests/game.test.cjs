const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const WebSocket = require("ws");
const { startBuzzServer } = require("../dist/server");
async function game(t, onWinner) {
  const port = 32000 + Math.floor(Math.random() * 20000);
  const server = await startBuzzServer({
    port,
    onWinner,
    resetHotkey: "F9",
    onResetHotkeyChange: () => false,
  });
  t.after(() => server.close());
  return async (role = "player", token, incremental = false) => {
    const socket = new WebSocket("ws://127.0.0.1:" + port + "/ws", {
      origin: "http://127.0.0.1:" + port,
    });
    await once(socket, "open");
    const send = (data) => socket.send(JSON.stringify(data));
    const messages = [];
    socket.on("message", (raw) => messages.push(JSON.parse(raw)));
    async function next(type = "state") {
      for (;;) {
        if (!messages.length)
          await once(socket, "message", { signal: AbortSignal.timeout(2500) });
        const msg = messages.shift();
        if (msg.type === type) return msg;
      }
    }
    send({ type: "hello", role, token, incremental });
    const initial = await next();
    return {
      socket,
      send,
      next,
      initial,
      async join(name, emoji, sound) {
        send({ type: "join", name, emoji, sound });
        const { token } = await next("joined");
        await next();
        return token;
      },
    };
  };
}
test("one buzz per player and round, no stale events", async (t) => {
  const open = await game(t),
    p = await open();
  await p.join("Лена");
  p.send({ type: "reset", round: 1 });
  p.send({ type: "buzz", round: 1 });
  assert.equal((await p.next()).rank, 1);
  p.send({ type: "buzz", round: 1 });
  assert.equal((await p.next()).rank, 1);
  const host = await open("host");
  assert.equal(host.initial.buzzes.length, 1);
  host.send({ type: "reset", round: 1 });
  assert.equal((await p.next()).round, 2);
  p.send({ type: "buzz", round: 1 });
  assert.equal((await p.next()).rank, 0);
  p.send({ type: "buzz", round: 2 });
  assert.equal((await p.next()).rank, 1);
});
test("resume preserves position and hides credentials", async (t) => {
  const open = await game(t),
    p = await open(),
    token = await p.join("A");
  p.send({ type: "buzz", round: 1 });
  await p.next();
  p.socket.close();
  await once(p.socket, "close");
  const resumed = await open("player", token);
  assert.equal(resumed.initial.rank, 1);
  const stranger = await open("player", "invalid");
  assert.equal(stranger.initial.name, undefined);
  assert.equal(
    JSON.stringify((await open("host")).initial).includes(token),
    false,
  );
});
test("simultaneous players receive individual ranks and overlay shows three", async (t) => {
  const open = await game(t);
  const players = await Promise.all(
    Array.from({ length: 32 }, async (_, i) => {
      const p = await open();
      await p.join("Team " + i);
      return p;
    }),
  );
  for (const p of players) p.send({ type: "buzz", round: 1 });
  const states = await Promise.all(players.map((p) => p.next()));
  assert.equal(new Set(states.map((x) => x.rank)).size, 32);
  assert.ok(states.every((x) => !x.players && !x.buzzes));
  const host = await open("host"),
    overlay = await open("overlay");
  assert.equal(host.initial.buzzes.length, 32);
  assert.deepEqual(overlay.initial.buzzes, host.initial.buzzes.slice(0, 3));
});

test("only the first valid buzz triggers the selected cue and reconnect stays silent", async (t) => {
  const cues = [];
  const open = await game(t, (id) => cues.push(id));
  const a = await open(),
    b = await open();
  const token = await a.join("Alice", "🚀", "duck");
  await b.join("Bob", "🔥", "spring");
  async function buzz(p, round) {
    p.send({ type: "buzz", round });
    return p.next();
  }
  await buzz(a, 1);
  await buzz(a, 1);
  await buzz(b, 1);
  const resumed = await open("player", token);
  assert.equal(resumed.initial.emoji, "🚀");
  assert.equal(resumed.initial.sound, "duck");
  const overlay = await open("overlay");
  assert.equal(overlay.initial.buzzes[0].emoji, "🚀");
  const host = await open("host");
  assert.deepEqual(cues, ["duck"]);
  host.send({ type: "reset", round: 1 });
  await a.next();
  await b.next();
  await buzz(a, 1);
  await buzz(b, 2);
  await buzz(a, 2);
  assert.deepEqual(cues, ["duck", "spring"]);
});

test("each sound choice has a distinct playable PCM clip", async (t) => {
  const open = await game(t);
  const { choices } = (await open()).initial;
  assert.equal(choices.sounds.length, 27);
  assert.equal(
    choices.sounds.filter((id) => id.startsWith("orch-")).length,
    15,
  );
  const clips = new Set();
  for (const id of choices.sounds) {
    const wav = require("node:fs").readFileSync(
      require("node:path").join(__dirname, "../public/sounds", id + ".wav"),
    );
    assert.equal(wav.toString("ascii", 0, 4), "RIFF");
    assert.equal(wav.toString("ascii", 8, 12), "WAVE");
    assert.equal(wav.readUInt16LE(20), 1);
    assert.equal(wav.readUInt16LE(34), 16);
    const stereo = id.startsWith("orch-");
    const channels = stereo ? 2 : 1,
      rate = stereo ? 48000 : 44100;
    assert.equal(wav.readUInt16LE(22), channels);
    assert.equal(wav.readUInt32LE(24), rate);
    assert.equal(wav.readUInt32LE(28), rate * channels * 2);
    assert.ok(wav.length < 2 * rate * channels * 2 + 44);
    assert.equal(wav.readUInt32LE(40), wav.length - 44);
    assert.ok(wav.subarray(44).some((x) => x !== 0));
    clips.add(wav.toString("base64"));
  }
  assert.equal(clips.size, choices.sounds.length);
});

test("mobile audio supports probes, suffixes, open-ended ranges and retries", async (t) => {
  const port = 32000 + Math.floor(Math.random() * 20000);
  const server = await startBuzzServer({
    port,
    resetHotkey: "F9",
    onResetHotkeyChange: () => false,
  });
  t.after(() => server.close());
  const url = new URL("/sounds/duck.wav", server.hostUrl);
  const head = await fetch(url, { method: "HEAD" });
  const size = Number(head.headers.get("content-length"));
  assert.equal(head.headers.get("accept-ranges"), "bytes");
  const all = Buffer.from(await (await fetch(url)).arrayBuffer());
  assert.equal(size, all.length);
  for (const [range, start, end] of [
    ["0-1", 0, 1],
    ["2-", 2, size - 1],
    ["-16", size - 16, size - 1],
    ["0-999999", 0, size - 1],
  ]) {
    const r = await fetch(url, { headers: { Range: "bytes=" + range } });
    assert.equal(r.status, 206);
    assert.equal(
      r.headers.get("content-range"),
      `bytes ${start}-${end}/${size}`,
    );
    assert.deepEqual(
      Buffer.from(await r.arrayBuffer()),
      all.subarray(start, end + 1),
    );
  }
  assert.equal(
    (await fetch(url, { headers: { Range: "bytes=" + size + "-" } })).status,
    416,
  );
});

test("incremental host receives only new places, with full snapshots after reset and reconnect", async (t) => {
  const open = await game(t);
  const a = await open(),
    b = await open();
  await a.join("A");
  await b.join("B");
  const host = await open("host", undefined, true);
  const legacy = await open("host");
  for (const [i, player] of [a, b].entries()) {
    player.send({ type: "buzz", round: 1 });
    const msg = await host.next("standings");
    assert.equal(msg.round, 1);
    assert.equal(msg.from, i);
    assert.equal(msg.players, undefined);
    assert.deepEqual(msg.buzzes, (await legacy.next()).buzzes.slice(i));
  }
  const resumed = await open("host", undefined, true);
  assert.deepEqual(
    resumed.initial.buzzes.map((x) => x.playerName),
    ["A", "B"],
  );
  host.send({ type: "reset", round: 1 });
  assert.deepEqual((await resumed.next()).buzzes, []);
  b.send({ type: "buzz", round: 2 });
  const next = await resumed.next("standings");
  assert.equal(next.from, 0);
  assert.equal(next.round, 2);
  assert.equal(next.buzzes[0].playerName, "B");
});
test("two tabs share a rank and only the last disconnect marks the player offline", async (t) => {
  const open = await game(t);
  const a = await open();
  const token = await a.join("Twin");
  const b = await open("player", token);
  a.send({ type: "buzz", round: 1 });
  assert.equal((await a.next()).rank, 1);
  assert.equal((await b.next()).rank, 1);
  a.socket.close();
  await once(a.socket, "close");
  const host = await open("host");
  assert.equal(host.initial.players[0].connected, true);
  assert.ok(!("sessions" in host.initial.players[0]));
  b.socket.close();
  assert.equal((await host.next()).players[0].connected, false);
  const c = await open("player", token);
  assert.equal(c.initial.rank, 1);
  assert.equal((await host.next()).players[0].connected, true);
});

test("each orchestral sound survives joining and plays once on first place", async (t) => {
  const cues = [];
  const open = await game(t, (id) => cues.push(id));
  const host = await open("host");
  const sounds = (await open()).initial.choices.sounds.filter((id) =>
    id.startsWith("orch-"),
  );
  assert.equal(sounds.length, 15);
  for (const [i, sound] of sounds.entries()) {
    const p = await open(),
      round = i + 1;
    await p.join("Player " + i, "🚀", sound);
    p.send({ type: "buzz", round });
    assert.equal((await p.next()).sound, sound);
    p.send({ type: "buzz", round });
    assert.equal((await p.next()).rank, 1);
    host.send({ type: "reset", round });
    assert.equal((await p.next()).round, round + 1);
  }
  assert.deepEqual(cues, sounds);
});

test("QR entry is self contained, compressed and permitted by its content policy", async (t) => {
  const port = 32000 + Math.floor(Math.random() * 20000);
  const server = await startBuzzServer({
    port,
    resetHotkey: "F9",
    onResetHotkeyChange: () => false,
  });
  t.after(() => server.close());
  const base = new URL(server.hostUrl).origin;
  const stats = async () => (await fetch(base + "/api/entry-stats")).json();
  assert.deepEqual(await stats(), { requests: 0, connections: 0, joins: 0 });
  const page = await fetch(base + "/player", {
    headers: { "accept-encoding": "gzip" },
  });
  assert.equal(page.status, 200);
  assert.equal(page.headers.get("content-encoding"), "gzip");
  const html = await page.text();
  const policy = page.headers.get("content-security-policy");
  assert.doesNotMatch(policy, /unsafe-inline/);
  assert.doesNotMatch(html, /<link[^>]*stylesheet|<script[^>]+src=/i);
  for (const tag of ["style", "script"]) {
    const body = html.match(
      new RegExp("<" + tag + ">([^]*?)</" + tag + ">"),
    )[1];
    assert.ok(body.length > 1000);
    const digest = require("node:crypto")
      .createHash("sha256")
      .update(body)
      .digest("base64");
    assert.ok(policy.includes(tag + "-src 'sha256-" + digest + "'"));
  }
  const plain = await fetch(base + "/player.html", {
    headers: { "accept-encoding": "gzip;q=0, identity" },
  });
  assert.equal(plain.headers.get("content-encoding"), null);
  assert.equal(await plain.text(), html);
  assert.ok(
    Number(page.headers.get("content-length")) < Buffer.byteLength(html),
  );
  assert.equal(
    (
      await fetch(
        new URL("/api/entry-stats", base.replace("127.0.0.1", "localhost")),
      )
    ).status,
    403,
  );
  const socket = new WebSocket("ws://127.0.0.1:" + port + "/ws", {
    origin: base,
  });
  await once(socket, "open");
  socket.send(JSON.stringify({ type: "hello", role: "player" }));
  await once(socket, "message");
  assert.deepEqual(await stats(), { requests: 2, connections: 1, joins: 0 });
  socket.send(JSON.stringify({ type: "join", name: "Player" }));
  await once(socket, "message");
  assert.deepEqual(await stats(), { requests: 2, connections: 1, joins: 1 });
  socket.close();
});

test("only the host removes the intended profile across tabs without changing existing places", async (t) => {
  const cues = [],
    open = await game(t, (sound) => cues.push(sound));
  const a = await open(),
    b = await open();
  const token = await a.join("Алекс", "🐼", "orch-boom");
  const other = await b.join("Алекс", "🔥", "cat");
  const tab = await open("player", token);
  a.send({ type: "buzz", round: 1 });
  await a.next();
  await tab.next();
  b.send({ type: "buzz", round: 1 });
  await b.next();
  const host = await open("host", undefined, true),
    overlay = await open("overlay");
  const [first, second] = host.initial.players;
  assert.ok(first.id && first.id !== second.id);
  assert.ok(!JSON.stringify(host.initial).includes(token));
  assert.ok(!JSON.stringify(overlay.initial).includes(first.id));
  const remove = { type: "removePlayer", playerId: first.id };
  for (const viewer of [b, overlay]) {
    viewer.send(remove);
    viewer.send({ type: "ping" });
    await viewer.next("pong");
  }
  assert.equal((await open("host")).initial.players.length, 2);
  host.send(remove);
  for (const session of [a, tab]) {
    const reset = await session.next();
    assert.equal(reset.removed, true);
    assert.equal(reset.name, undefined);
    assert.equal(reset.rank, undefined);
    assert.equal(reset.choices.sounds.length, 27);
  }
  const updated = await host.next();
  assert.deepEqual(updated.players, [second]);
  assert.deepEqual(updated.buzzes, host.initial.buzzes);
  assert.equal((await open("player", other)).initial.rank, 2);
  const stale = await open("player", token);
  assert.equal(stale.initial.removed, true);
  assert.equal(stale.initial.name, undefined);
  const fresh = await a.join("Саша", "👑", "tada");
  assert.notEqual(fresh, token);
  const restored = await host.next();
  assert.equal(restored.players[1].name, "Саша");
  assert.notEqual(restored.players[1].id, first.id);
  host.send(remove);
  assert.deepEqual((await host.next()).players, restored.players);
  host.send({ type: "reset", round: 1 });
  assert.equal((await a.next()).round, 2);
  a.send({ type: "buzz", round: 2 });
  assert.equal((await a.next()).rank, 1);
  assert.deepEqual(cues, ["orch-boom", "tada"]);
});
test("removing an offline player resets their next resume but preserves unrelated preferences", async (t) => {
  const open = await game(t),
    a = await open();
  const token = await a.join("Offline");
  a.socket.close();
  await once(a.socket, "close");
  const host = await open("host");
  const id = host.initial.players[0].id;
  host.send({ type: "removePlayer", playerId: id });
  let msg;
  do {
    msg = await host.next();
  } while (msg.players.length);
  assert.equal((await open("player", token)).initial.removed, true);
  assert.equal(
    (await open("player", "old-game-token")).initial.removed,
    undefined,
  );
});
