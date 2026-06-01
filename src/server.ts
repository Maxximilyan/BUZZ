import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { URL } from "node:url";
import QRCode from "qrcode";
import { WebSocketServer, WebSocket } from "ws";
import { getLanIp } from "./lan";

type ClientRole = "host" | "overlay" | "player";

type Player = {
  id: string;
  name: string;
  connected: boolean;
};

type Buzz = {
  id: string;
  playerId: string;
  playerName: string;
  at: number;
};

type Client = {
  socket: WebSocket;
  role: ClientRole;
  playerId?: string;
};

type AppState = {
  round: number;
  players: Player[];
  buzzes: Buzz[];
};

type ClientMessage = {
  type?: string;
  name?: string;
  role?: ClientRole;
  playerId?: string;
};

const contentTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml; charset=utf-8"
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
  onResetHotkeyChange: (accelerator: string) => boolean;
};

export async function startBuzzServer(options: BuzzServerOptions): Promise<BuzzServer> {
  const port = options.port ?? 3000;
  const lanIp = getLanIp();
  let resetHotkey = options.resetHotkey;
  const state: AppState = {
    round: 1,
    players: [],
    buzzes: []
  };
  const clients = new Set<Client>();

  const playerUrl = `http://${lanIp}:${port}/player`;
  const hostUrl = `http://${lanIp}:${port}/host`;
  const overlayUrl = `http://${lanIp}:${port}/overlay`;
  const qrDataUrl = await QRCode.toDataURL(playerUrl, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 320
  });

  const server = http.createServer((request, response) => {
    if (!request.url) {
      response.writeHead(400);
      response.end("Bad request");
      return;
    }

    const requestUrl = new URL(request.url, hostUrl);

    if (requestUrl.pathname === "/api/info") {
      sendJson(response, {
        lanIp,
        port,
        hostUrl,
        playerUrl,
        overlayUrl,
        resetHotkey,
        qrDataUrl
      });
      return;
    }

    if (requestUrl.pathname === "/api/settings/hotkey") {
      if (request.method === "GET") {
        sendJson(response, { resetHotkey });
        return;
      }

      if (request.method === "POST") {
        readJsonBody<{ resetHotkey?: string }>(request)
          .then((body) => {
            const nextHotkey = body.resetHotkey?.trim();
            if (!nextHotkey) {
              sendJson(response, { ok: false, resetHotkey, message: "Hotkey is empty." }, 400);
              return;
            }

            const changed = options.onResetHotkeyChange(nextHotkey);
            if (!changed) {
              sendJson(response, { ok: false, resetHotkey, message: "Hotkey is already used by another app." }, 409);
              return;
            }

            resetHotkey = nextHotkey;
            sendJson(response, { ok: true, resetHotkey });
          })
          .catch(() => {
            sendJson(response, { ok: false, resetHotkey, message: "Invalid JSON." }, 400);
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

      response.writeHead(200, {
        "Content-Type": contentTypes[path.extname(filePath)] ?? "application/octet-stream",
        "Cache-Control": "no-store"
      });
      response.end(data);
    });
  });

  const wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", (socket) => {
    const client: Client = { socket, role: "host" };
    clients.add(client);

    socket.on("message", (rawMessage) => {
      try {
        const message = JSON.parse(rawMessage.toString()) as ClientMessage;
        handleMessage(client, message);
      } catch {
        sendTo(client, { type: "error", message: "Invalid message." });
      }
    });

    socket.on("close", () => {
      clients.delete(client);
      if (client.playerId) {
        const player = state.players.find((item) => item.id === client.playerId);
        const hasActiveConnection = [...clients].some((item) => item.playerId === client.playerId);
        if (player && !hasActiveConnection) {
          player.connected = false;
          broadcastState();
        }
      }
    });

    sendTo(client, { type: "state", state });
  });

  function handleMessage(client: Client, message: ClientMessage) {
    if (message.type === "hello") {
      client.role = message.role ?? "host";
      if (client.role === "player" && message.playerId) {
        resumePlayer(client, message.playerId);
        return;
      }
      sendTo(client, { type: "state", state });
      return;
    }

    if (message.type === "join") {
      const name = normalizeName(message.name);
      const player: Player = {
        id: createId(),
        name,
        connected: true
      };
      state.players.push(player);
      client.role = "player";
      client.playerId = player.id;
      sendTo(client, { type: "joined", playerId: player.id, playerName: player.name });
      broadcastState();
      return;
    }

    if (message.type === "buzz" && client.playerId) {
      const player = state.players.find((item) => item.id === client.playerId);
      const alreadyBuzzed = state.buzzes.some((item) => item.playerId === client.playerId);

      if (player && !alreadyBuzzed) {
        state.buzzes.push({
          id: createId(),
          playerId: player.id,
          playerName: player.name,
          at: Date.now()
        });
        broadcastState();
      }
      return;
    }

    if (message.type === "reset") {
      resetRound();
    }
  }

  function resumePlayer(client: Client, playerId: string) {
    const player = state.players.find((item) => item.id === playerId);
    if (!player) {
      sendTo(client, { type: "resumeFailed" });
      sendTo(client, { type: "state", state });
      return;
    }

    client.role = "player";
    client.playerId = player.id;
    player.connected = true;
    sendTo(client, { type: "resumed", playerId: player.id, playerName: player.name });
    broadcastState();
  }

  function broadcastState() {
    for (const client of clients) {
      sendTo(client, { type: "state", state });
    }
  }

  function resetRound() {
    state.round += 1;
    state.buzzes = [];
    broadcastState();
  }

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "0.0.0.0", () => {
      server.off("error", reject);
      resolve();
    });
  });

  return {
    port,
    lanIp,
    hostUrl,
    playerUrl,
    overlayUrl,
    resetRound,
    close: () =>
      new Promise((resolve, reject) => {
        wss.close(() => {
          server.close((error) => {
            if (error) {
              reject(error);
              return;
            }
            resolve();
          });
        });
      })
  };
}

function resolvePublicPath(route: string): string | null {
  const cleanRoute = route === "/" ? "/host" : route;
  const pageMap: Record<string, string> = {
    "/host": "host.html",
    "/player": "player.html",
    "/overlay": "overlay.html"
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

function sendJson(response: http.ServerResponse, data: unknown, statusCode = 200) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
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

function normalizeName(name: string | undefined): string {
  const trimmed = name?.trim();
  if (!trimmed) {
    return `Player ${Math.floor(Math.random() * 900 + 100)}`;
  }

  return trimmed.slice(0, 32);
}

function createId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function resolvePublicDir(): string {
  const candidates = [
    path.join(__dirname, "..", "public"),
    path.join(process.resourcesPath ?? "", "public"),
    path.join(process.resourcesPath ?? "", "app.asar", "public")
  ];

  return candidates.find((candidate) => fs.existsSync(candidate)) ?? candidates[0];
}
