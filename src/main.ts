import fs from "node:fs";
import path from "node:path";
import { app, BrowserWindow, globalShortcut, shell } from "electron";
import { startBuzzServer, BuzzServer } from "./server";

const DEFAULT_RESET_HOTKEY = "F9";

let server: BuzzServer | null = null;
let hostWindow: BrowserWindow | null = null;
let overlayWindow: BrowserWindow | null = null;
let activeResetHotkey = "";

type AppConfig = {
  resetHotkey: string;
};

async function createWindows() {
  const config = loadConfig();
  server = await startBuzzServer({
    port: Number(process.env.BUZZ_PORT ?? 3000),
    resetHotkey: config.resetHotkey,
    onResetHotkeyChange: (accelerator) => {
      const registered = registerResetHotkey(accelerator);
      if (registered) {
        saveConfig({ resetHotkey: accelerator });
      }
      return registered;
    }
  });
  registerResetHotkey(config.resetHotkey);

  console.log(`BUZZ server listening on 0.0.0.0:${server.port}`);
  console.log(`Host: ${server.hostUrl}`);
  console.log(`Player QR URL: ${server.playerUrl}`);
  console.log(`Overlay: ${server.overlayUrl}`);

  hostWindow = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    title: "BUZZ Host",
    backgroundColor: "#f5f7fb",
    webPreferences: {
      contextIsolation: true
    }
  });

  overlayWindow = new BrowserWindow({
    width: 420,
    height: 240,
    minWidth: 300,
    minHeight: 180,
    title: "BUZZ Overlay",
    alwaysOnTop: true,
    frame: false,
    transparent: true,
    hasShadow: false,
    backgroundColor: "#00000000",
    webPreferences: {
      contextIsolation: true
    }
  });

  hostWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  await hostWindow.loadURL(server.hostUrl);
  await overlayWindow.loadURL(server.overlayUrl);
}

function registerResetHotkey(accelerator: string): boolean {
  const previousHotkey = activeResetHotkey;
  if (previousHotkey) {
    globalShortcut.unregister(previousHotkey);
  }

  const registered = globalShortcut.register(accelerator, () => {
    server?.resetRound();
  });

  if (!registered) {
    if (previousHotkey) {
      globalShortcut.register(previousHotkey, () => {
        server?.resetRound();
      });
    }
    return false;
  }

  activeResetHotkey = accelerator;
  console.log(`Global reset hotkey: ${accelerator}`);
  return true;
}

function loadConfig(): AppConfig {
  try {
    const configPath = getConfigPath();
    if (!fs.existsSync(configPath)) {
      return { resetHotkey: DEFAULT_RESET_HOTKEY };
    }

    const config = JSON.parse(fs.readFileSync(configPath, "utf-8")) as Partial<AppConfig>;
    return { resetHotkey: config.resetHotkey || DEFAULT_RESET_HOTKEY };
  } catch {
    return { resetHotkey: DEFAULT_RESET_HOTKEY };
  }
}

function saveConfig(config: AppConfig) {
  const configPath = getConfigPath();
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), "utf-8");
}

function getConfigPath(): string {
  return path.join(app.getPath("userData"), "config.json");
}

function logError(error: unknown) {
  const message = error instanceof Error ? `${error.stack ?? error.message}` : String(error);
  console.error(message);

  try {
    const logPath = path.join(app.getPath("userData"), "startup-error.log");
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    fs.writeFileSync(logPath, message, "utf-8");
  } catch {
    // Ignore logging failures during shutdown.
  }
}

app.whenReady().then(() => {
  createWindows().catch((error) => {
    logError(error);
    app.quit();
  });
});

app.on("window-all-closed", () => {
  app.quit();
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});

app.on("before-quit", async (event) => {
  if (!server) {
    return;
  }

  event.preventDefault();
  const activeServer = server;
  server = null;
  await activeServer.close();
  app.quit();
});
