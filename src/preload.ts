import { contextBridge, ipcRenderer } from "electron";
contextBridge.exposeInMainWorld("buzzDesktop", {
  version: () => ipcRenderer.invoke("buzz-update", "version"),
  check: () => ipcRenderer.invoke("buzz-update", "check"),
  install: () => ipcRenderer.invoke("buzz-update", "install"),
  onProgress: (listener: (progress: number) => void) => {
    ipcRenderer.on("update-progress", (_, percent: number) =>
      listener(percent),
    );
  },
  onWinner: (listener: (sound: string) => void) => {
    ipcRenderer.on("winner-sound", (_, sound: string) => listener(sound));
  },
  toggle: () => ipcRenderer.invoke("toggle-overlay"),
  onOverlay: (listener: (open: boolean) => void) => {
    ipcRenderer.on("overlay-state", (_, open: boolean) => listener(open));
  },
});
