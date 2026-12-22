import fs from "node:fs";
import path from "node:path";
import {
  app,
  BrowserWindow,
  globalShortcut,
  dialog,
  ipcMain,
  shell,
} from "electron";
import {
  checkLatest,
  stageUpdate,
  restartWithUpdate,
  type Update,
} from "./updates";
import { ensureShortcut } from "./shortcut";
import { startBuzzServer, BuzzServer } from "./server";

const DEFAULT_RESET_HOTKEY = "F9";

let server: BuzzServer | null = null;
let hostWindow: BrowserWindow | null = null;

let activeResetHotkey = "";

type AppConfig = {
  resetHotkey: string;
};

async function createWindows() {
  const config = loadConfig();
  server = await startBuzzServer({
    port: Number(process.env.BUZZ_PORT ?? 3000),
    resetHotkey: registerResetHotkey(config.resetHotkey)
      ? config.resetHotkey
      : "",
    onWinner: (sound) => {
      if (hostWindow && !hostWindow.isDestroyed())
        hostWindow.webContents.send("winner-sound", sound);
    },
    onResetHotkeyChange: (accelerator) => {
      const registered = registerResetHotkey(accelerator);
      if (registered) {
        try {
          saveConfig({ resetHotkey: accelerator });
        } catch (error) {
          logError(error);
        }
      }
      return registered;
    },
  });

  console.log(`BUZZ server listening on 0.0.0.0:${server.port}`);
  console.log(`Host: ${server.hostUrl}`);
  console.log(`Player QR URL: ${server.playerUrl}`);
  console.log(`Overlay: ${server.overlayUrl}`);

  hostWindow = new BrowserWindow({
    autoHideMenuBar: true,
    width: 1180,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    title: "BUZZ Host",
    backgroundColor: "#101115",
    webPreferences: {
      contextIsolation: true,
      autoplayPolicy: "no-user-gesture-required",
      preload: path.join(__dirname, "preload.js"),
    },
  });

  // Only the desktop host may request updates. The renderer never supplies a path or URL.
  const hostUrl = server.hostUrl;
  const launcher =
    app.isPackaged && process.platform === "win32"
      ? process.env.PORTABLE_EXECUTABLE_FILE
      : undefined;
  let available: Update | null = null;
  let busy = false;
  ipcMain.handle("buzz-update", async (event, action) => {
    if (
      event.sender !== hostWindow?.webContents ||
      event.senderFrame !== event.sender.mainFrame ||
      event.senderFrame.url !== hostUrl ||
      busy
    )
      return { status: "failed" };
    busy = true;
    try {
      const current = app.getVersion();
      if (action === "version") return { current };
      if (action === "check") {
        available = null;
        available = await checkLatest(current);
        return {
          status: available
            ? launcher
              ? "available"
              : "portableOnly"
            : "latest",
          current,
          version: available?.version,
        };
      }
      if (action !== "install" || !available || !launcher)
        return { status: "failed" };
      const update = available;
      const staged = await stageUpdate(launcher, update, (percent) => {
        if (!event.sender.isDestroyed())
          event.sender.send("update-progress", percent);
      });
      try {
        await restartWithUpdate(
          launcher,
          staged,
          update.hash,
          app.getPath("userData"),
        );
      } catch (error) {
        await fs.promises.unlink(staged).catch(() => {});
        throw error;
      }
      available = null;
      setImmediate(() => app.quit());
      return { status: "restarting" };
    } catch (error) {
      logError(error);
      return { status: action === "check" ? "checkFailed" : "installFailed" };
    } finally {
      busy = false;
    }
  });

  const overlayUrl = new URL("/overlay", server.hostUrl).href;
  let overlay: BrowserWindow | null = null;
  hostWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  ipcMain.handle("toggle-overlay", async (event) => {
    if (event.sender !== hostWindow?.webContents) return;
    if (overlay) {
      overlay.close();
      return;
    }
    const win = (overlay = new BrowserWindow({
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
      show: false,
    }));
    win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    win.webContents.on("will-navigate", (e) => e.preventDefault());
    win.on("closed", () => {
      overlay = null;
      if (hostWindow && !hostWindow.isDestroyed())
        hostWindow.webContents.send("overlay-state", false);
    });
    await win.loadURL(overlayUrl);
    if (!win.isDestroyed()) {
      win.showInactive();
      event.sender.send("overlay-state", true);
    }
  });
  hostWindow.webContents.on("did-finish-load", () =>
    hostWindow?.webContents.send("overlay-state", !!overlay),
  );
  hostWindow.webContents.on("will-navigate", (e) => e.preventDefault());
  hostWindow.on("closed", () => {
    if (server) app.quit();
  });
  await hostWindow.loadURL(server.hostUrl);
}

function registerResetHotkey(accelerator: string): boolean {
  if (!accelerator) return false;
  if (accelerator === activeResetHotkey) return true;
  try {
    if (!globalShortcut.register(accelerator, () => server?.resetRound()))
      return false;
  } catch {
    return false;
  }
  if (activeResetHotkey) globalShortcut.unregister(activeResetHotkey);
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

    const config = JSON.parse(
      fs.readFileSync(configPath, "utf-8"),
    ) as Partial<AppConfig>;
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
  const message =
    error instanceof Error ? `${error.stack ?? error.message}` : String(error);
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
  const launcher = process.env.PORTABLE_EXECUTABLE_FILE;
  if (process.platform === "win32" && app.isPackaged && launcher) {
    try {
      ensureShortcut(
        shell,
        app.getPath("desktop"),
        app.getPath("userData"),
        launcher,
      );
    } catch (error) {
      logError(error);
    }
  }
  createWindows().catch((error) => {
    logError(error);
    dialog.showErrorBox("BUZZ", String(error));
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
