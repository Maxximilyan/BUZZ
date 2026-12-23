import { randomUUID } from "node:crypto";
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
];
type Player = {
  emoji: string;
  sound: string;
  name: string;
  rank: number;
  connected: boolean;
};
type Client = {
  socket: WebSocket;
  role?: ClientRole;
  player?: Player;
  alive: boolean;
};
type ClientMessage = {
  type: string;
  role?: ClientRole;
  token?: string;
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
  const buzzes: {
    emoji: string;
    playerName: string;
    at: number;
    delta: number;
  }[] = [];
  let started = 0;
  const clients = new Set<Client>();

  const playerUrl = `http://${lanIp}:${port}/player`;
  const hostUrl = `http://127.0.0.1:${port}/host`;
  const overlayUrl = `http://${lanIp}:${port}/overlay`;
  const qrDataUrl = await QRCode.toDataURL(playerUrl, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 640,
  });

  const server = http.createServer((request, response) => {
    if (!request.url) {
      response.writeHead(400);
      response.end("Bad request");
      return;
    }

    response.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",
    );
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
      ["/host", "/host.html", "/api/info", "/api/settings/hotkey"].includes(
        requestUrl.pathname,
      )
    ) {
      response.writeHead(403).end();
      return;
    }
    if (!local && requestUrl.pathname === "/") requestUrl.pathname = "/player";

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

    fs.readFile(filePath, (error, data) => {
      if (error) {
        response.writeHead(404);
        response.end("Not found");
        return;
      }

      if (path.extname(filePath) === ".wav") {
        serveAudio(request, response, data);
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
    const client: Client = { socket, alive: true };
    clients.add(client);
    socket.on("error", () => socket.terminate());
    socket.on("pong", () => {
      client.alive = true;
    });
    socket.on("close", () => {
      clients.delete(client);
      const player = client.player;
      if (player && ![...clients].some((c) => c.player === player)) {
        player.connected = false;
        publish("host");
      }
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
          if (msg.token) client.player = players.get(msg.token);
          if (client.player) {
            client.player.connected = true;
            publish("host");
          }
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
          name: msg.name.trim().slice(0, 32),
          emoji:
            msg.emoji && emojis.includes(msg.emoji) ? msg.emoji : emojis[0],
          sound:
            msg.sound && sounds.includes(msg.sound) ? msg.sound : sounds[0],
          rank: 0,
          connected: true,
        };
        players.set(token, client.player);
        sendTo(client, { type: "joined", token });
        snapshot(client);
        publish("host");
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
          for (const c of clients) if (c.player === player) snapshot(c);
          scheduleStandings();
        } else snapshot(client);
      }
    });
  });
  function snapshot(c: Client) {
    if (c.role === "player")
      sendTo(c, {
        type: "state",
        round,
        name: c.player?.name,
        emoji: c.player?.emoji,
        sound: c.player?.sound,
        choices: c.player ? undefined : { emojis, sounds },
        rank: c.player?.rank,
      });
    else if (c.role === "host")
      sendTo(c, {
        type: "state",
        round,
        players: [...players.values()],
        buzzes,
      });
    else if (c.role === "overlay")
      sendTo(c, { type: "state", round, buzzes: buzzes.slice(0, 3) });
  }
  function publish(role: ClientRole) {
    for (const c of clients) if (c.role === role) snapshot(c);
  }
  // Coalesce bursts without delaying the individual player's confirmation.
  let pending = false;
  function scheduleStandings() {
    if (pending) return;
    pending = true;
    setImmediate(() => {
      pending = false;
      publish("host");
      publish("overlay");
    });
  }
  function resetRound() {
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
    "/player": "player.html",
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
  res.setHeader("Cache-Control", "no-cache");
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
