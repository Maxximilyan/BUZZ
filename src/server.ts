import { gzipSync } from "node:zlib";
import { createHash, randomUUID } from "node:crypto";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { URL } from "node:url";
import QRCode from "qrcode";
import { WebSocketServer, WebSocket } from "ws";
import { getLanIp } from "./lan";

type ClientRole = "host" | "overlay" | "player";

const emojis = [
  "⚡",
  "🔥",
  "😎",
  "🚀",
  "🐯",
  "👑",
  "🦊",
  "🐼",
  "👽",
  "💎",
  "🎯",
  "🍒",
];
const sounds = [
  "ding",
  "bubbles",
  "sparkle",
  "duck",
  "spring",
  "cat",
  "xylophone",
  "cork",
  "typebell",
  "honk",
  "whistle",
  "tada",
  "orch-boom",
  "orch-trombone",
  "orch-rimshot",
  "orch-bonk",
  "orch-tiptoe",
  "orch-meep",
  "orch-piano",
  "orch-cash",
  "orch-ohyeah",
  "orch-villain",
  "orch-scratch",
  "orch-klaxon",
  "orch-pie",
  "orch-curtain",
  "orch-drama",
];
type Player = {
  id: string;
  emoji: string;
  sound: string;
  name: string;
  rank: number;
  sessions: Set<Client>;
};
type Client = {
  socket: WebSocket;
  role?: ClientRole;
  player?: Player;
  alive: boolean;
  incremental?: boolean;
  sent: number;
};
type ClientMessage = {
  type: string;
  role?: ClientRole;
  incremental?: boolean;
  token?: string;
  playerId?: string;
  round?: number;
  name?: string;
  emoji?: string;
  sound?: string;
};
const contentTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wav": "audio/wav",
  ".png": "image/png",
  ".svg": "image/svg+xml; charset=utf-8",
};

const publicDir = resolvePublicDir();
const basePolicy =
  "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'";

// An incomplete stylesheet request can prevent even the connection status
// from painting. Keep the QR entry point independent of follow-up HTTP reads.
async function preparePlayerPage() {
  const [template, css, js] = await Promise.all(
    ["player.html", "styles.css", "app.js"].map(async (name) =>
      // HTML parsers normalize Windows newlines before evaluating CSP hashes.
      (await fs.promises.readFile(path.join(publicDir, name), "utf8")).replace(
        /\r\n?/g,
        "\n",
      ),
    ),
  );
  const hash = (source: string) =>
    "'sha256-" + createHash("sha256").update(source).digest("base64") + "'";
  const html = template
    .replace(
      '<link rel="stylesheet" href="/styles.css" />',
      () => "<style>" + css + "</style>",
    )
    .replace(
      '<script src="/app.js"></script>',
      () => "<script>" + js + "</script>",
    );
  const plain = Buffer.from(html);
  return {
    plain,
    gzip: gzipSync(plain),
    policy:
      basePolicy + "; style-src " + hash(css) + "; script-src " + hash(js),
  };
}

export type BuzzServer = {
  port: number;
  lanIp: string;
  hostUrl: string;
  playerUrl: string;
  overlayUrl: string;
  resetRound: () => void;
  close: () => Promise<void>;
};

type BuzzServerOptions = {
  port?: number;
  resetHotkey: string;
  onWinner?: (sound: string) => void;
  onResetHotkeyChange: (accelerator: string) => boolean;
};

export async function startBuzzServer(
  options: BuzzServerOptions,
): Promise<BuzzServer> {
  const port = options.port ?? 3000;
  const lanIp = getLanIp();
  let resetHotkey = options.resetHotkey;
  let round = 1;
  const players = new Map<string, Player>();
  // A sleeping phone may miss the removal. Forget its saved profile on resume
  // without discarding preferences on an ordinary server restart.
  const removedTokens = new Set<string>();
  const buzzes: {
    emoji: string;
    playerName: string;
    at: number;
    delta: number;
  }[] = [];
  let started = 0;
  const clients = new Set<Client>();

  const displays = new Set<Client>();
  // Share reads between mobile range probes and the desktop sound player.
  const audioPaths = new Set(
    sounds.map((id) => path.join(publicDir, "sounds", id + ".wav")),
  );
  const audio = new Map<string, Promise<Buffer>>();
  const playerUrl = `http://${lanIp}:${port}/player`;
  const hostUrl = `http://127.0.0.1:${port}/host`;
  const overlayUrl = `http://${lanIp}:${port}/overlay`;
  const qrDataUrl = await QRCode.toDataURL(playerUrl, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 640,
  });

  const playerPage = await preparePlayerPage();
  // Count events, not devices. No addresses, nicknames or tokens are recorded.
  const entryStats = { requests: 0, connections: 0, joins: 0 };
  const server = http.createServer((request, response) => {
    if (!request.url) {
      response.writeHead(400);
      response.end("Bad request");
      return;
    }

    response.setHeader("Content-Security-Policy", basePolicy);
    let requestUrl: URL;
    try {
      requestUrl = new URL(request.url, hostUrl);
    } catch {
      response.writeHead(400).end();
      return;
    }
    if (requestUrl.pathname === "/favicon.ico") {
      response.writeHead(204).end();
      return;
    }
    const local = isLocal(request);
    if (
      !local &&
      [
        "/host",
        "/host.html",
        "/api/entry-stats",
        "/api/info",
        "/api/settings/hotkey",
      ].includes(requestUrl.pathname)
    ) {
      response.writeHead(403).end();
      return;
    }
    if (!local && requestUrl.pathname === "/") requestUrl.pathname = "/player";

    if (requestUrl.pathname === "/api/entry-stats") {
      sendJson(response, entryStats);
      return;
    }
    if (
      requestUrl.pathname === "/player" ||
      requestUrl.pathname === "/player.html"
    ) {
      if (request.method === "GET") entryStats.requests++;
      const gzip = (request.headers["accept-encoding"] ?? "")
        .split(",")
        .some((item) => {
          const [coding, quality] = item
            .trim()
            .toLowerCase()
            .split(/\s*;\s*q=/);
          return (
            coding === "gzip" && (quality === undefined || Number(quality) > 0)
          );
        });
      const page = gzip ? playerPage.gzip : playerPage.plain;
      if (gzip) response.setHeader("Content-Encoding", "gzip");
      response.writeHead(200, {
        "Content-Security-Policy": playerPage.policy,
        "Content-Type": contentTypes[".html"],
        "Cache-Control": "no-store",
        "Content-Length": page.length,
        Vary: "Accept-Encoding",
      });
      response.end(request.method === "HEAD" ? undefined : page);
      return;
    }
    if (requestUrl.pathname === "/api/info") {
      sendJson(response, {
        lanIp,
        port,
        hostUrl,
        playerUrl,
        overlayUrl,
        resetHotkey,
        qrDataUrl,
        sounds,
      });
      return;
    }

    if (requestUrl.pathname === "/api/settings/hotkey") {
      if (request.method === "GET") {
        sendJson(response, { resetHotkey });
        return;
      }

      if (
        request.method === "POST" &&
        request.headers.origin === new URL(hostUrl).origin
      ) {
        readJsonBody<{ resetHotkey?: string }>(request)
          .then((body) => {
            const nextHotkey = body.resetHotkey?.trim();
            if (!nextHotkey) {
              sendJson(
                response,
                { ok: false, resetHotkey, message: "Hotkey is empty." },
                400,
              );
              return;
            }

            const changed = options.onResetHotkeyChange(nextHotkey);
            if (!changed) {
              sendJson(
                response,
                {
                  ok: false,
                  resetHotkey,
                  message: "Hotkey is already used by another app.",
                },
                409,
              );
              return;
            }

            resetHotkey = nextHotkey;
            sendJson(response, { ok: true, resetHotkey });
          })
          .catch(() => {
            sendJson(
              response,
              { ok: false, resetHotkey, message: "Invalid JSON." },
              400,
            );
          });
        return;
      }

      response.writeHead(405);
      response.end("Method not allowed");
      return;
    }

    const filePath = resolvePublicPath(requestUrl.pathname);
    if (!filePath) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }

    if (audioPaths.has(filePath)) {
      let clip = audio.get(filePath);
      if (!clip) {
        clip = fs.promises.readFile(filePath);
        audio.set(filePath, clip);
      }
      clip.then(
        (data) => serveAudio(request, response, data),
        () => {
          audio.delete(filePath);
          response.writeHead(404).end();
        },
      );
      return;
    }
    fs.readFile(filePath, (error, data) => {
      if (error) {
        response.writeHead(404);
        response.end("Not found");
        return;
      }

      response.writeHead(200, {
        "Content-Type":
          contentTypes[path.extname(filePath)] ?? "application/octet-stream",
        "Cache-Control": "no-store",
      });
      response.end(data);
    });
  });

  function isLocal(req: http.IncomingMessage) {
    return (
      req.socket.remoteAddress === "127.0.0.1" &&
      req.headers.host === new URL(hostUrl).host
    );
  }
  const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 2048 });
  wss.on("connection", (socket, req) => {
    if (req.headers.origin !== "http://" + req.headers.host) {
      socket.close(1008);
      return;
    }
    const client: Client = { socket, alive: true, sent: 0 };
    clients.add(client);
    socket.on("error", () => socket.terminate());
    socket.on("pong", () => {
      client.alive = true;
    });
    socket.on("close", () => {
      clients.delete(client);
      displays.delete(client);
      const player = client.player;
      if (player && player.sessions.delete(client) && !player.sessions.size)
        scheduleStandings(true);
    });
    socket.on("message", (raw) => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (!msg) return;
      if (msg.type === "ping") {
        sendTo(client, { type: "pong" });
        return;
      }
      if (msg.type === "hello" && !client.role) {
        if (msg.role === "host" && isLocal(req)) client.role = "host";
        else if (msg.role === "overlay") client.role = "overlay";
        else {
          client.role = "player";
          entryStats.connections++;
          if (msg.token) client.player = players.get(msg.token);
          if (client.player) {
            entryStats.joins++;
            if (!client.player.sessions.size) scheduleStandings(true);
            client.player.sessions.add(client);
          }
        }
        if (client.role !== "player") {
          displays.add(client);
          client.incremental = msg.incremental === true;
        }
        snapshot(
          client,
          client.role === "player" &&
            !!msg.token &&
            removedTokens.has(msg.token),
        );
        return;
      }
      if (client.role === "host" && msg.type === "removePlayer") {
        for (const [token, player] of players) {
          if (player.id !== msg.playerId) continue;
          players.delete(token);
          removedTokens.add(token);
          // Return every tab to the join form. Already recorded places stand.
          for (const session of player.sessions) {
            session.player = undefined;
            snapshot(session, true);
          }
          player.sessions.clear();
          scheduleStandings(true);
          return;
        }
        snapshot(client);
        return;
      }
      if (
        client.role === "host" &&
        msg.type === "reset" &&
        msg.round === round
      ) {
        resetRound();
        return;
      }
      if (client.role !== "player") return;
      if (
        msg.type === "join" &&
        !client.player &&
        typeof msg.name === "string" &&
        msg.name.trim()
      ) {
        const token = randomUUID();
        client.player = {
          id: randomUUID(),
          name: msg.name.trim().slice(0, 32),
          emoji:
            msg.emoji && emojis.includes(msg.emoji) ? msg.emoji : emojis[0],
          sound:
            msg.sound && sounds.includes(msg.sound) ? msg.sound : sounds[0],
          rank: 0,
          sessions: new Set([client]),
        };
        players.set(token, client.player);
        entryStats.joins++;
        sendTo(client, { type: "joined", token });
        snapshot(client);
        scheduleStandings(true);
        return;
      }
      const player = client.player;
      if (msg.type === "buzz" && player) {
        if (msg.round === round && !player.rank) {
          const now = performance.now();
          if (!buzzes.length) started = now;
          player.rank = buzzes.push({
            playerName: player.name,
            emoji: player.emoji,
            at: Date.now(),
            delta: Math.round(now - started),
          });
          if (player.rank === 1) options.onWinner?.(player.sound);
          for (const c of player.sessions) snapshot(c);
          scheduleStandings();
        } else snapshot(client);
      }
    });
  });
  function snapshot(c: Client, removed = false) {
    if (c.role === "player")
      sendTo(c, {
        type: "state",
        round,
        removed: removed || undefined,
        name: c.player?.name,
        emoji: c.player?.emoji,
        sound: c.player?.sound,
        choices: c.player ? undefined : { emojis, sounds },
        rank: c.player?.rank,
      });
    else if (c.role === "host") {
      c.sent = buzzes.length;
      sendTo(c, {
        type: "state",
        round,
        players: Array.from(
          players.values(),
          ({ id, name, emoji, sound, rank, sessions }) => ({
            id,
            name,
            emoji,
            sound,
            rank,
            connected: sessions.size > 0,
          }),
        ),
        buzzes,
      });
    } else if (c.role === "overlay") {
      c.sent = Math.min(buzzes.length, 3);
      sendTo(c, { type: "state", round, buzzes: buzzes.slice(0, 3) });
    }
  }
  // Each display gets a full snapshot on hello/reset. WebSockets keep subsequent
  // additions ordered. Older hosts can still request the original snapshots.
  let pending = false;
  let rosterChanged = false;
  function scheduleStandings(roster = false) {
    rosterChanged ||= roster;
    if (pending) return;
    pending = true;
    setImmediate(() => {
      pending = false;
      for (const c of displays) {
        if (c.role === "overlay") {
          if (c.sent < Math.min(3, buzzes.length)) snapshot(c);
        } else if (rosterChanged || !c.incremental) snapshot(c);
        else if (c.sent < buzzes.length) {
          sendTo(c, {
            type: "standings",
            round,
            from: c.sent,
            buzzes: buzzes.slice(c.sent),
          });
          c.sent = buzzes.length;
        }
      }
      rosterChanged = false;
    });
  }
  function resetRound() {
    rosterChanged = false;
    round++;
    buzzes.length = 0;
    for (const player of players.values()) player.rank = 0;
    for (const c of clients) snapshot(c);
  }
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "0.0.0.0", () => {
      server.off("error", reject);
      resolve();
    });
  });
  const heartbeat = setInterval(() => {
    for (const c of clients) {
      if (!c.alive) c.socket.terminate();
      else {
        c.alive = false;
        c.socket.ping();
      }
    }
  }, 10000);
  return {
    port,
    lanIp,
    hostUrl,
    playerUrl,
    overlayUrl,
    resetRound,
    close: () =>
      new Promise((resolve, reject) => {
        clearInterval(heartbeat);
        for (const socket of wss.clients) socket.terminate();
        wss.close(() => {
          server.close((error) => {
            if (error) {
              reject(error);
              return;
            }
            resolve();
          });
        });
      }),
  };
}

function resolvePublicPath(route: string): string | null {
  const cleanRoute = route === "/" ? "/host" : route;
  const pageMap: Record<string, string> = {
    "/host": "host.html",
    "/overlay": "overlay.html",
  };

  const page = pageMap[cleanRoute];
  if (page) {
    return path.join(publicDir, page);
  }

  const requestedPath = path.normalize(path.join(publicDir, cleanRoute));
  if (!requestedPath.startsWith(publicDir)) {
    return null;
  }

  return requestedPath;
}

function sendJson(
  response: http.ServerResponse,
  data: unknown,
  statusCode = 200,
) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(data));
}

function readJsonBody<T>(request: http.IncomingMessage): Promise<T> {
  return new Promise((resolve, reject) => {
    let body = "";

    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 10_000) {
        request.destroy();
        reject(new Error("Body is too large."));
      }
    });

    request.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}") as T);
      } catch (error) {
        reject(error);
      }
    });

    request.on("error", reject);
  });
}

function sendTo(client: Client, data: unknown) {
  if (client.socket.readyState === WebSocket.OPEN) {
    client.socket.send(JSON.stringify(data));
  }
}

function resolvePublicDir(): string {
  const candidates = [
    path.join(__dirname, "..", "public"),
    path.join(process.resourcesPath ?? "", "public"),
    path.join(process.resourcesPath ?? "", "app.asar", "public"),
  ];

  return (
    candidates.find((candidate) => fs.existsSync(candidate)) ?? candidates[0]
  );
}

// Mobile media players may probe the first two bytes before requesting the rest.
function serveAudio(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  data: Buffer,
) {
  const size = data.length;
  res.setHeader("Content-Type", "audio/wav");
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Cache-Control", "private, max-age=3600");
  const match =
    req.method === "GET" && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? "");
  if (match && (match[1] || match[2])) {
    const start = match[1]
      ? Number(match[1])
      : Math.max(0, size - Number(match[2]));
    const end =
      match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
    if (start > end) {
      res.writeHead(416, { "Content-Range": "bytes */" + size }).end();
      return;
    }
    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Content-Length": end - start + 1,
    });
    res.end(data.subarray(start, end + 1));
    return;
  }
  res.writeHead(200, { "Content-Length": size });
  res.end(req.method === "HEAD" ? undefined : data);
}
