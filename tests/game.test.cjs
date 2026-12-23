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
  return async (role = "player", token) => {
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
    send({ type: "hello", role, token });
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
  assert.equal(choices.sounds.length, 12);
  const clips = new Set();
  for (const id of choices.sounds) {
    const wav = require("node:fs").readFileSync(
      require("node:path").join(__dirname, "../public/sounds", id + ".wav"),
    );
    assert.equal(wav.toString("ascii", 0, 4), "RIFF");
    assert.equal(wav.toString("ascii", 8, 12), "WAVE");
    assert.equal(wav.readUInt16LE(20), 1);
    assert.equal(wav.readUInt16LE(34), 16);
    assert.equal(wav.readUInt32LE(24), 44100);
    assert.ok(wav.length < 2 * 44100 * 2 + 44);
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

test("SImulator: one signal per team race, independent queue and official confirmation", async (t) => {
  const hub = await require("./hub.cjs")();
  t.after(() => hub.close());
  const played = [];
  const open = await game(t, (s) => played.push(s));
  const host = await open("host");
  async function waitFor(client, predicate) {
    for (;;) {
      const state = await client.next();
      if (predicate(state)) return state;
    }
  }
  host.send({ type: "simulator", port: hub.port });
  const waiting = await waitFor(host, (s) => s.sync?.phase === "siWaiting");
  assert.deepEqual(waiting.sync.teams, ["Лисы", "Коты", "Совы"]);
  async function join(name, team) {
    const p = await open();
    await p.join(name, "⚡", "duck");
    p.send({ type: "team", team });
    await waitFor(p, (s) => s.team === team);
    return p;
  }
  const a = await join("A", "Лисы"),
    b = await join("B", "Лисы"),
    c = await join("C", "Коты");
  a.send({ type: "buzz", round: waiting.round });
  const probe = await open("overlay");
  assert.deepEqual(probe.initial.buzzes, []);
  hub.signal("TRY");
  const { round } = await waitFor(a, (s) => s.sync.phase === "siOpen");
  const received = hub.next();
  a.send({ type: "buzz", round });
  await received;
  b.send({ type: "buzz", round });
  c.send({ type: "buzz", round });
  const order = await waitFor(host, (s) => s.buzzes.length === 2);
  assert.deepEqual(
    order.buzzes.map((x) => [x.team, x.playerName]),
    [
      ["Лисы", "A"],
      ["Коты", "C"],
    ],
  );
  assert.equal((await waitFor(b, (s) => s.rank > 0)).rank, 1);
  assert.equal((await waitFor(c, (s) => s.rank > 0)).rank, 2);
  assert.deepEqual(played, []);
  hub.signal("ORAL_ANSWER", "Коты");
  hub.signal("ORAL_ANSWER", "Лисы");
  hub.signal("ORAL_ANSWER", "Лисы");
  await waitFor(host, (s) => s.sync.phase === "siConfirmed");
  assert.deepEqual(played, ["duck"]);
  assert.deepEqual(hub.presses, ["Лисы"]);
  hub.signal("CANCEL");
  hub.signal("TRY");
  const next = await waitFor(c, (s) => s.round > round);
  assert.equal(next.round, round + 1);
  const second = hub.next();
  c.send({ type: "buzz", round: next.round });
  await second;
  assert.deepEqual(hub.presses, ["Лисы", "Коты"]);
  hub.seats.get("Коты").terminate();
  await waitFor(host, (s) => s.sync.phase === "siLost");
  host.send({ type: "simulator", port: 0 });
  const standalone = await waitFor(host, (s) => !s.sync);
  assert.equal(standalone.buzzes.length, 0);
});

test("SImulator: unconfirmed press stays silent, closes and cannot leak into next race", async (t) => {
  const hub = await require("./hub.cjs")(["A", "B"]);
  t.after(() => hub.close());
  const cues = [];
  const open = await game(t, (sound) => cues.push(sound));
  const host = await open("host"),
    player = await open();
  await player.join("Alex");
  const wait = async (c, phase) => {
    for (;;) {
      const msg = await c.next();
      if (msg.sync?.phase === phase) return msg;
    }
  };
  host.send({ type: "simulator", port: hub.port });
  const locked = await wait(player, "siWaiting");
  player.send({ type: "team", team: "B" });
  await player.next();
  player.send({ type: "buzz", round: locked.round });
  assert.equal((await player.next()).rank, 0);
  hub.signal("TRY");
  const first = await wait(player, "siOpen");
  player.send({ type: "buzz", round: first.round });
  const status = await wait(host, "siUnconfirmed");
  assert.equal(status.sync.leader, "B");
  assert.deepEqual(cues, []);
  hub.signal("CANCEL");
  await wait(player, "siWaiting");
  hub.signal("ORAL_ANSWER", "B");
  hub.signal("TRY");
  const fresh = await wait(player, "siOpen");
  assert.equal(fresh.rank, 0);
  player.send({ type: "buzz", round: first.round });
  assert.equal((await player.next()).rank, 0);
  assert.deepEqual(hub.presses, ["B"]);
  assert.deepEqual(cues, []);
});

for (const [label, names, teamNames, expected] of [
  ["empty seats", Array(10).fill(""), undefined, ["Команда 1", "Команда 2"]],
  ["named and empty seats", ["A", "B", "", ""], undefined, ["A", "B"]],
  [
    "reserve existing name before new one",
    ["B", "", ""],
    ["A", "B"],
    ["A", "B"],
  ],
]) {
  test("SImulator: " + label, async (t) => {
    const hub = await require("./hub.cjs")(names);
    t.after(() => hub.close());
    const open = await game(t),
      host = await open("host");
    host.send({ type: "simulator", port: hub.port, teamNames });
    assert.equal((await host.next()).sync.phase, "siConnecting");
    const state = await host.next();
    assert.equal(state.sync.phase, "siWaiting");
    assert.deepEqual(state.sync.teams, expected);
    assert.deepEqual([...hub.seats.keys()].sort(), [...expected].sort());
    assert.deepEqual(names.filter(Boolean).sort(), [...expected].sort());
  });
}
